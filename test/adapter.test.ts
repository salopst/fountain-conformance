import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createFountainJsAdapter } from '../src/adapters/fountain-js';
import { runManifest } from '../src/fixtures';
import { readFixtureManifest } from '../src/validate';

const root = path.resolve(__dirname, '..');

test('fountain-js adapter runs the delivered core and torture corpora', async () => {
  const adapter = createFountainJsAdapter(process.env.FOUNTAIN_JS_PATH ?? 'fountain-js');
  const results = [];
  for (const relative of ['fixtures/core/manifest.json', 'torture/manifest.json']) {
    const filePath = path.join(root, relative);
    results.push(...await runManifest(adapter, readFixtureManifest(filePath), path.dirname(filePath)));
  }
  const failures = results.filter((result) => !result.pass);
  if (process.env.REQUIRE_FOUNTAIN_ADAPTER === '1') {
    assert.deepEqual(failures, []);
  } else {
    assert.ok(results.length >= 35);
    console.log(`Adapter compatibility: ${results.length - failures.length}/${results.length} fixtures passed; ${failures.length} failures reported.`);
  }
});
