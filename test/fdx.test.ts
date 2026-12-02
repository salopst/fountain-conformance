import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exportFdx } from '../src/fdx';
import { readJson } from '../src/validate';
import { FountainDocument } from '../src/model';
import { validateFdxFile } from '../src/xml-validate';

const root = path.resolve(__dirname, '..');

test('FDX export preserves supported semantics and reports losses', async () => {
  const document = readJson<FountainDocument>(path.join(root, 'examples', 'minimal.ast.json'));
  const exported = exportFdx(document);
  for (const expected of ['Number="1A"', 'Alignment="Center"', 'DualDialogue', 'José, por favor.', 'StartsNewPage="Yes"', 'Bold+Italic']) {
    assert.ok(exported.xml.includes(expected), expected);
  }
  for (const code of ['lyrics_semantics_loss', 'section_mapping_loss', 'boneyard_omitted', 'note_anchor_approximate']) {
    assert.ok(exported.issues.some((issue) => issue.code === code), code);
  }

  const temporary = mkdtempSync(path.join(os.tmpdir(), 'fc-fdx-test-'));
  try {
    const filePath = path.join(temporary, 'example.fdx');
    writeFileSync(filePath, exported.xml);
    const validation = await validateFdxFile(filePath, exported.xml);
    assert.equal(validation.valid, true, JSON.stringify(validation.results));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

test('FDX invalid fixtures are rejected by the validation pipeline', async () => {
  const directory = path.join(root, 'fixtures', 'fdx', 'invalid');
  for (const name of readdirSync(directory).filter((file) => file.endsWith('.fdx'))) {
    const filePath = path.join(directory, name);
    const validation = await validateFdxFile(filePath, readFileSync(filePath, 'utf8'));
    assert.equal(validation.valid, false, name);
  }
});
