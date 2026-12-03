# Fountain Conformance

Vendor-neutral Fountain 1.1 conformance fixtures, parser adapters, JSON Schemas, and independent FDX tooling with mandatory **XSD, RELAX NG, and Schematron** validation.

> Status: 0.1.0, useful prototype. The FDX schemas are an independent empirical profile, not Final Draft certification or a substitute for application round-trip testing.

## Included

- 31 core Fountain fixtures and 12 standalone torture fixtures.
- A feature matrix covering the official Fountain 1.1 constructs and semantics consulted in `rnkn/fountain-mode`.
- A normalised AST with JSON Schema validation for documents, fixture manifests, feature matrices, and compatibility reports.
- A parser-adapter API and `fountain-js` adapter that preserves ordered title fields, boneyards, notes, lyrics, dual dialogue, and Unicode.
- FDX export with explicit loss reports for boneyards, lyric semantics, sections, custom metadata, and approximate note anchors.
- `schemas/fdx-core.xsd`, `schemas/fdx-core.rng`, and `schemas/fdx-conformance.sch`.
- Valid and invalid XML fixtures, including semantic failures and a forbidden-DOCTYPE case.
- No screenplay corpus or other third-party content. The Blackadder house profile is separate and contains no episode transcripts.

## Requirements

- Node.js 22 or later.
- Python 3 with `lxml` for the RELAX NG and Schematron validation command.
- A Fountain parser only when running adapter/corpus commands. `fountain-js` is an optional peer dependency and a development dependency for compatibility reports.

## Install and verify

```sh
npm ci
npm run build
npm run test:all
npm run validate
```

`npm test` runs TypeScript, AST, adapter, CLI, FDX, and XSD tests. `npm run test:xml` runs the additional Python/lxml XSD, RELAX NG, and Schematron tests. `npm run test:all` runs both.

## CLI

During development, use `npx tsx src/cli.ts ...`. After `npm run build`, use `node dist/cli.js ...` or the `fountain-conformance` binary from an installed package.

### Validate the delivered suite

```sh
npx tsx src/cli.ts validate
```

This checks fixture schemas, feature-matrix references, and all valid/invalid FDX fixtures through every XML validation layer.

### Run a parser against core and torture fixtures

```sh
npx tsx src/cli.ts run --adapter /absolute/path/to/fountain-js/dist/index.js --output reports/core-fountain-js.json
```

A non-zero exit means that one or more fixtures failed. The JSON report records every mismatch rather than hiding parser differences.

### Smoke-test a directory of Fountain files

```sh
npx tsx src/cli.ts corpus --adapter /absolute/path/to/fountain-js/dist/index.js /path/to/fountain-directory --fdx
```

`--fdx` also exports every parsed file and requires it to pass XSD, RELAX NG, and Schematron. Error-severity lint diagnostics fail the file even when its AST is structurally valid.

### Generate AST for a downstream site

```sh
npx tsx src/cli.ts ast --adapter /absolute/path/to/fountain-js/dist/index.js input.fountain output.ast.json --validation output.validation.json
```

The AST output is schema-valid JSON suitable for a semantic site renderer. The validation report records the source SHA-256, parser identity/version, and diagnostics. Error-severity issues prevent AST publication; warnings remain visible in the report.

### Export a normalised AST to FDX

```sh
npx tsx src/cli.ts fdx examples/minimal.ast.json /tmp/minimal.fdx
```

The command validates the AST, writes the FDX only after all XML validation layers pass, and prints any semantic loss warnings.

### Inspect feature coverage

```sh
npx tsx src/cli.ts report
```

## Repository layout

- `src/` — TypeScript library, adapter, exporter, validators, and CLI.
- `schemas/` — JSON Schema, XSD, RELAX NG, and Schematron documents.
- `fixtures/core/` — neutral Fountain 1.1 fixtures.
- `fixtures/fdx/` — valid and intentionally invalid FDX documents.
- `torture/` — delivered pathological Fountain inputs and their manifest.
- `profiles/` — core and Blackadder feature matrices.
- `examples/` — small neutral Fountain, AST, and generated FDX examples.
- `xml/` — Python/lxml XSD, RELAX NG, and Schematron validator plus tests.
- `docs/` — architecture, mappings, licensing, and reference-consultation notes.
- `reports/` — generated parser compatibility reports.

## Dogfood results

On 2 December 2026, using the patched `salopst/fountain-js` adapter:

- **43/43** core and torture fixture expectations passed.
- The torture corpus correctly reported **8 clean passes and 4 intentional error cases**.
- **27/27** external Blackadder Fountain files passed parsing and FDX validation. Those transcripts are not bundled.

## Licence and provenance

MIT. See `LICENSE`, `docs/licensing.md`, and `docs/emacs-consultation.md`. The project consults other implementations semantically but does not copy GPL/AGPL code or screenplay content. Final Draft and FDX are referenced for interoperability; no endorsement is implied.
