#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createFountainJsAdapter } from './adapters/fountain-js';
import { exportFdx } from './fdx';
import { runManifest, FixtureResult } from './fixtures';
import { FountainDocument, ValidationIssue } from './model';
import { readFixtureManifest, readJson, validateDocument, validateWithSchema } from './validate';
import { validateFdxFile } from './xml-validate';

const root = path.resolve(__dirname, '..');

function issuesText(issues: ValidationIssue[]): string {
  return issues.map((issue) => `    [${issue.severity}] ${issue.code}: ${issue.message}`).join('\n');
}

function manifests() {
  return [
    path.join(root, 'fixtures', 'core', 'manifest.json'),
    path.join(root, 'torture', 'manifest.json'),
  ].map((filePath) => ({ filePath, manifest: readFixtureManifest(filePath), baseDirectory: path.dirname(filePath) }));
}

async function validateSuite(): Promise<number> {
  const loaded = manifests();
  const fixtureIds = new Set(loaded.flatMap(({ manifest }) => manifest.fixtures.map((fixture) => fixture.id)));
  const problems: string[] = [];
  for (const profile of ['fountain-1.1.json', 'blackadder.json']) {
    const filePath = path.join(root, 'profiles', profile);
    const matrix = readJson<{ features: { id: string; required: boolean; fixtureIds: string[] }[] }>(filePath);
    const issues = validateWithSchema('feature-matrix.schema.json', matrix, filePath);
    problems.push(...issues.map((issue) => issue.message));
    for (const feature of matrix.features) {
      if (feature.required && feature.fixtureIds.length === 0) problems.push(`${feature.id}: required feature has no fixtures`);
      for (const id of feature.fixtureIds) {
        if (!fixtureIds.has(id)) problems.push(`${feature.id}: unknown fixture ${id}`);
      }
    }
  }

  for (const [directoryName, expectedValid] of [['valid', true], ['invalid', false]] as const) {
    const directory = path.join(root, 'fixtures', 'fdx', directoryName);
    if (!existsSync(directory)) continue;
    for (const fileName of readdirSync(directory).filter((name) => name.endsWith('.fdx')).sort()) {
      const filePath = path.join(directory, fileName);
      const result = await validateFdxFile(filePath, readFileSync(filePath, 'utf8'));
      if (result.valid !== expectedValid) {
        problems.push(`${directoryName}/${fileName}: expected valid=${expectedValid}\n${issuesText(result.results.flatMap((entry) => entry.valid ? [] : [{ code: entry.kind, message: entry.errors.join('; '), severity: 'error' as const }]))}`);
      }
    }
  }

  if (problems.length > 0) {
    console.error(problems.join('\n'));
    return 1;
  }
  const fixtureCount = loaded.reduce((count, { manifest }) => count + manifest.fixtures.length, 0);
  console.log(`PASS: ${fixtureCount} Fountain fixtures, feature matrices, and FDX XSD/RELAX NG/Schematron fixtures.`);
  return 0;
}

function report(results: FixtureResult[], adapter: { name: string; version: string }, profile: string) {
  const passed = results.filter((result) => result.pass).length;
  return {
    parser: { name: adapter.name, version: adapter.version },
    profile,
    results: results.map(({ id, pass, issues }) => ({ id, pass, issues })),
    summary: { total: results.length, passed, failed: results.length - passed },
  };
}

async function runAdapter(modulePath: string, output?: string): Promise<number> {
  const adapter = createFountainJsAdapter(modulePath);
  const results: FixtureResult[] = [];
  for (const { manifest, baseDirectory } of manifests()) {
    results.push(...await runManifest(adapter, manifest, baseDirectory));
  }
  const reportValue = report(results, adapter, 'fountain-1.1');
  const schemaIssues = validateWithSchema('compatibility-report.schema.json', reportValue, 'report');
  if (schemaIssues.length > 0) throw new Error(issuesText(schemaIssues));
  const json = JSON.stringify(reportValue, null, 2) + '\n';
  if (output) {
    mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
    writeFileSync(output, json);
  }
  console.log(json);
  return reportValue.summary.failed === 0 ? 0 : 1;
}

function walkFountain(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkFountain(filePath);
    return entry.isFile() && filePath.endsWith('.fountain') ? [filePath] : [];
  }).sort();
}

async function runCorpus(modulePath: string, directory: string, includeFdx: boolean): Promise<number> {
  const adapter = createFountainJsAdapter(modulePath);
  const files = walkFountain(directory);
  if (files.length === 0) throw new Error(`No .fountain files found under ${directory}`);
  const results: FixtureResult[] = [];
  const temporary = mkdtempSync(path.join(os.tmpdir(), 'fountain-conformance-corpus-'));
  try {
    for (const filePath of files) {
      const id = path.relative(directory, filePath);
      try {
        const document = await adapter.parse(readFileSync(filePath, 'utf8'), id);
        const issues = [
          ...validateDocument(document),
          ...document.warnings.filter((warning) => warning.severity === 'error'),
        ];
        if (includeFdx) {
          const exported = exportFdx(document);
          const output = path.join(temporary, `${id.replace(/[^a-z0-9]+/gi, '-')}.fdx`);
          writeFileSync(output, exported.xml);
          const validation = await validateFdxFile(output, exported.xml);
          issues.push(...validation.results.filter((result) => !result.valid).flatMap((result) => result.errors.map((message) => ({ code: result.kind, message, severity: 'error' as const }))));
        }
        results.push({ id, pass: issues.length === 0, issues });
      } catch (error) {
        results.push({ id, pass: false, issues: [{ code: 'parse_error', severity: 'error', message: error instanceof Error ? error.message : String(error) }] });
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  const reportValue = report(results, adapter, 'fountain-1.1-corpus');
  console.log(JSON.stringify(reportValue, null, 2));
  return reportValue.summary.failed === 0 ? 0 : 1;
}

async function exportAst(modulePath: string, input: string, output: string, validationOutput?: string): Promise<number> {
  const adapter = createFountainJsAdapter(modulePath);
  const source = readFileSync(input, 'utf8');
  const document = await adapter.parse(source, input);
  const issues = [
    ...validateDocument(document),
    ...document.warnings.filter((warning) => warning.severity === 'error'),
  ];
  const report = {
    source: { name: path.basename(input), sha256: createHash('sha256').update(source).digest('hex') },
    parser: { name: adapter.name, version: adapter.version },
    valid: issues.length === 0,
    issues,
  };
  if (validationOutput) {
    const schemaIssues = validateWithSchema('ast-validation.schema.json', report, 'validation');
    if (schemaIssues.length > 0) throw new Error(issuesText(schemaIssues));
    mkdirSync(path.dirname(path.resolve(validationOutput)), { recursive: true });
    writeFileSync(validationOutput, JSON.stringify(report, null, 2) + '\n');
  }
  if (issues.length > 0) {
    console.error(issuesText(issues));
    return 1;
  }
  mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  writeFileSync(output, JSON.stringify(document, null, 2) + '\n');
  console.log(`PASS: ${output} contains a schema-valid AST from ${adapter.name} ${adapter.version}.`);
  return 0;
}

async function exportDocument(input: string, output: string): Promise<number> {
  const document = readJson<FountainDocument>(input);
  const issues = validateDocument(document);
  if (issues.length > 0) {
    console.error(issuesText(issues));
    return 1;
  }
  const exported = exportFdx(document);
  const temporary = mkdtempSync(path.join(os.tmpdir(), 'fountain-conformance-fdx-'));
  try {
    const candidate = path.join(temporary, 'candidate.fdx');
    writeFileSync(candidate, exported.xml);
    const validation = await validateFdxFile(candidate, exported.xml);
    if (!validation.valid) {
      const validationErrors = validation.results
        .filter((result) => !result.valid)
        .flatMap((result) => result.errors.map((message) => ({ code: result.kind, message, severity: 'error' as const })));
      console.error(issuesText(validationErrors));
      return 1;
    }
    mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
    copyFileSync(candidate, output);
    for (const issue of exported.issues) console.error(`[${issue.severity}] ${issue.code}: ${issue.message}`);
    console.log(`PASS: ${output} validates against XSD, RELAX NG, and Schematron.`);
    return 0;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

async function main(): Promise<number> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'validate': return validateSuite();
    case 'run': {
      const adapter = args[0] === '--adapter' ? args[1] : 'fountain-js';
      const outputIndex = args.indexOf('--output');
      return runAdapter(adapter, outputIndex >= 0 ? args[outputIndex + 1] : undefined);
    }
    case 'corpus': {
      if (args[0] !== '--adapter' || !args[1] || !args[2]) throw new Error('Usage: corpus --adapter MODULE DIRECTORY [--fdx]');
      return runCorpus(args[1], path.resolve(args[2]), args.includes('--fdx'));
    }
    case 'ast': {
      if (args[0] !== '--adapter' || args.length < 4) throw new Error('Usage: ast --adapter MODULE INPUT.fountain OUTPUT.ast.json [--validation FILE]');
      const validationIndex = args.indexOf('--validation');
      return exportAst(args[1], path.resolve(args[2]), path.resolve(args[3]), validationIndex >= 0 ? path.resolve(args[validationIndex + 1]) : undefined);
    }
    case 'fdx': {
      if (args.length !== 2) throw new Error('Usage: fdx INPUT.ast.json OUTPUT.fdx');
      return exportDocument(path.resolve(args[0]), path.resolve(args[1]));
    }
    case 'report': {
      console.log(readFileSync(path.join(root, 'profiles', 'fountain-1.1.json'), 'utf8'));
      return 0;
    }
    default:
      console.log(`Fountain Conformance\n\nCommands:\n  validate\n  run [--adapter MODULE] [--output FILE]\n  corpus --adapter MODULE DIRECTORY [--fdx]\n  ast --adapter MODULE INPUT.fountain OUTPUT.ast.json [--validation FILE]\n  fdx INPUT.ast.json OUTPUT.fdx\n  report`);
      return command ? 1 : 0;
  }
}

main().then((code) => {
  process.exitCode = code;
}).catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
