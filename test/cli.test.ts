import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const tsx = path.join(root, 'node_modules', '.bin', 'tsx');

test('validate command checks the delivered suite', () => {
  const output = execFileSync(tsx, [path.join(root, 'src', 'cli.ts'), 'validate'], { cwd: root, encoding: 'utf8' });
  assert.match(output, /PASS:/);
});

test('fdx command exports and validates a document', () => {
  const temporary = mkdtempSync(path.join(os.tmpdir(), 'fc-cli-test-'));
  try {
    const output = path.join(temporary, 'example.fdx');
    execFileSync(tsx, [path.join(root, 'src', 'cli.ts'), 'fdx', path.join(root, 'examples', 'minimal.ast.json'), output], { cwd: root, encoding: 'utf8' });
    assert.ok(existsSync(output));
    assert.match(readFileSync(output, 'utf8'), /<FinalDraft/);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

test('run command emits a compatibility report', () => {
  const adapter = process.env.FOUNTAIN_JS_PATH ?? 'fountain-js';
  const result = spawnSync(tsx, [path.join(root, 'src', 'cli.ts'), 'run', '--adapter', adapter], { cwd: root, encoding: 'utf8' });
  const report = JSON.parse(result.stdout);
  assert.equal(report.profile, 'fountain-1.1');
  assert.ok(report.summary.total >= 35);
  if (process.env.REQUIRE_FOUNTAIN_ADAPTER === '1') {
    assert.equal(report.summary.failed, 0);
    assert.equal(result.status, 0);
  }
});

test('corpus command reports intentional torture errors without hiding passes', () => {
  const adapter = process.env.FOUNTAIN_JS_PATH ?? 'fountain-js';
  const result = spawnSync(tsx, [path.join(root, 'src', 'cli.ts'), 'corpus', '--adapter', adapter, path.join(root, 'torture'), '--fdx'], { cwd: root, encoding: 'utf8' });
  const report = JSON.parse(result.stdout);
  assert.equal(report.summary.total, 12);
  assert.ok(report.summary.failed >= 4);
  for (const code of ['invalid_dual_dialogue', 'invalid_scene_number', 'unclosed_boneyard', 'unclosed_note']) {
    assert.ok(report.results.some((entry) => entry.issues.some((issue) => issue.code === code)), code);
  }
  assert.equal(result.status, 1);
});
