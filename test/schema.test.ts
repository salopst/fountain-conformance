import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFixtureManifest, readJson, validateDocument, validateWithSchema } from '../src/validate';
import { FountainDocument } from '../src/model';

const root = path.resolve(__dirname, '..');

test('example AST validates against the document schema', () => {
  const document = readJson<FountainDocument>(path.join(root, 'examples', 'minimal.ast.json'));
  assert.deepEqual(validateDocument(document), []);
});

test('document schema rejects missing required metadata', () => {
  const issues = validateDocument({});
  assert.ok(issues.length > 0);
  assert.ok(issues.some((issue) => issue.code === 'schema_validation'));
});

test('core and torture manifests validate against their schema', () => {
  assert.ok(readFixtureManifest(path.join(root, 'fixtures', 'core', 'manifest.json')).fixtures.length >= 25);
  assert.ok(readFixtureManifest(path.join(root, 'torture', 'manifest.json')).fixtures.length >= 10);
});

test('feature matrices validate against their schema', () => {
  for (const name of ['fountain-1.1.json', 'blackadder.json']) {
    const matrix = readJson(path.join(root, 'profiles', name));
    assert.deepEqual(validateWithSchema('feature-matrix.schema.json', matrix), []);
  }
});
