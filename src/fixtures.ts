import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ExpectedElement, Fixture, FixtureManifest, ParserAdapter, ValidationIssue, projectElement } from './model';
import { validateDocument } from './validate';

export interface FixtureResult {
  id: string;
  pass: boolean;
  issues: ValidationIssue[];
  actual?: ExpectedElement[];
}

function comparable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, comparable(entry)]));
  }
  return value;
}

export async function runFixture(adapter: ParserAdapter, fixture: Fixture, baseDirectory: string): Promise<FixtureResult> {
  const issues: ValidationIssue[] = [];
  let source = fixture.source;
  if (fixture.sourceFile) source = readFileSync(path.resolve(baseDirectory, fixture.sourceFile), 'utf8');
  if (source === undefined) throw new Error(`${fixture.id} has neither source nor sourceFile`);

  try {
    const document = await adapter.parse(source, fixture.id);
    issues.push(...validateDocument(document));
    if (fixture.expect.titlePage) {
      const expectedTitle = JSON.stringify(comparable(fixture.expect.titlePage));
      const actualTitle = JSON.stringify(comparable(document.titlePage.map((field) => ({ key: field.key, values: field.values.map((value) => value.text) }))));
      if (expectedTitle !== actualTitle) {
        issues.push({ code: 'title_page_mismatch', severity: 'error', message: `Expected ${expectedTitle}\nReceived ${actualTitle}` });
      }
    }
    const actual = document.elements.map(projectElement);
    if (fixture.expect.elements) {
      const expectedJson = JSON.stringify(comparable(fixture.expect.elements));
      const actualJson = JSON.stringify(comparable(actual));
      if (expectedJson !== actualJson) {
        issues.push({
          code: 'fixture_mismatch',
          severity: 'error',
          message: `Expected ${expectedJson}\nReceived ${actualJson}`,
        });
      }
    }
    for (const expected of fixture.expect.issues ?? []) {
      if (!document.warnings.some((warning) => warning.code === expected.code && (!expected.severity || warning.severity === expected.severity))) {
        issues.push({ code: 'missing_expected_issue', severity: 'error', message: `Expected issue ${expected.code} was not reported.` });
      }
    }
    return { id: fixture.id, pass: issues.length === 0, issues, actual };
  } catch (error) {
    const expectedError = fixture.expect.issues?.some((issue) => issue.code === 'parse_error' && issue.severity !== 'warning');
    if (expectedError) {
      return { id: fixture.id, pass: true, issues: [] };
    }
    issues.push({ code: 'parse_error', severity: 'error', message: error instanceof Error ? error.message : String(error) });
    return { id: fixture.id, pass: false, issues };
  }
}

export async function runManifest(adapter: ParserAdapter, manifest: FixtureManifest, baseDirectory: string): Promise<FixtureResult[]> {
  const results: FixtureResult[] = [];
  for (const fixture of manifest.fixtures) {
    results.push(await runFixture(adapter, fixture, baseDirectory));
  }
  return results;
}
