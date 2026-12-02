import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { validateXML } from 'xmllint-wasm';

const execFileAsync = promisify(execFile);

export interface XmlValidationResult {
  kind: string;
  valid: boolean;
  errors: string[];
}

export async function validateFdxWithXsd(xml: string): Promise<XmlValidationResult> {
  const schema = readFileSync(path.resolve(__dirname, '..', 'schemas', 'fdx-core.xsd'), 'utf8');
  const result = await validateXML({
    xml: [{ fileName: 'document.fdx', contents: xml }],
    schema: [schema],
  });
  return {
    kind: 'xsd-wasm',
    valid: result.valid,
    errors: result.errors.map((error) => error.message),
  };
}

export async function validateFdxWithLxml(documentPath: string): Promise<{ valid: boolean; results: XmlValidationResult[] }> {
  const root = path.resolve(__dirname, '..');
  const script = path.join(root, 'xml', 'validate.py');
  const args = [
    script,
    documentPath,
    '--xsd', path.join(root, 'schemas', 'fdx-core.xsd'),
    '--relaxng', path.join(root, 'schemas', 'fdx-core.rng'),
    '--schematron', path.join(root, 'schemas', 'fdx-conformance.sch'),
    '--json',
  ];
  try {
    const { stdout } = await execFileAsync('python3', args, { maxBuffer: 4 * 1024 * 1024 });
    return JSON.parse(stdout);
  } catch (error) {
    const candidate = error as { stdout?: string; message?: string };
    if (candidate.stdout) {
      try {
        return JSON.parse(candidate.stdout);
      } catch {
        // Preserve the useful process error below.
      }
    }
    throw new Error(candidate.message ?? 'Python/lxml validation failed');
  }
}

export async function validateFdxFile(documentPath: string, xml: string): Promise<{ valid: boolean; results: XmlValidationResult[] }> {
  const [xsd, extended] = await Promise.all([validateFdxWithXsd(xml), validateFdxWithLxml(documentPath)]);
  const results = [xsd, ...extended.results];
  return { valid: results.every((result) => result.valid), results };
}
