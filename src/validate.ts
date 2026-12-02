import { readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv, { ValidateFunction } from 'ajv/dist/2020';
import { FixtureManifest, FountainDocument, ValidationIssue } from './model';

const ajv = new Ajv({ allErrors: true, strict: false });
const validators = new Map<string, ValidateFunction>();

function validator(schemaName: string): ValidateFunction {
  const cached = validators.get(schemaName);
  if (cached) return cached;
  const schemaPath = path.resolve(__dirname, '..', 'schemas', schemaName);
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  const compiled = ajv.compile(schema);
  validators.set(schemaName, compiled);
  return compiled;
}

export function validateWithSchema(schemaName: string, value: unknown, instancePath = '$'): ValidationIssue[] {
  const validate = validator(schemaName);
  const valid = validate(value);
  if (valid) return [];
  return (validate.errors ?? []).map((error) => ({
    code: 'schema_validation',
    severity: 'error' as const,
    message: `${instancePath}${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
  }));
}

export function validateDocument(document: FountainDocument): ValidationIssue[] {
  return validateWithSchema('document.schema.json', document, 'document');
}

export function readFixtureManifest(filePath: string): FixtureManifest {
  const manifest = JSON.parse(readFileSync(filePath, 'utf8')) as FixtureManifest;
  const issues = validateWithSchema('fixture-manifest.schema.json', manifest, filePath);
  if (issues.length > 0) {
    throw new Error(issues.map((issue) => issue.message).join('\n'));
  }
  const seen = new Set<string>();
  for (const fixture of manifest.fixtures) {
    if (seen.has(fixture.id)) throw new Error(`Duplicate fixture id: ${fixture.id}`);
    seen.add(fixture.id);
  }
  return manifest;
}

export function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}
