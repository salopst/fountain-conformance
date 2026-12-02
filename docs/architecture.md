# Architecture

## Pipeline

1. **Fountain source** is supplied inline or as a `.fountain` file in a fixture/corpus manifest.
2. **A parser adapter** returns a normalised `FountainDocument`. The adapter API is deliberately small: `name`, `version`, and `parse()`.
3. **Adapter normalisation** retains ordered title fields, rich text, inline notes, boneyards, scene numbers, speech elements, and dual-dialogue sides.
4. **JSON Schema** validates the AST, fixture manifests, feature matrices, and compatibility reports.
5. **FDX export** maps supported semantics into an independent Final Draft XML profile and returns structured loss issues.
6. **XML validation** applies XSD, RELAX NG, and Schematron. Export commands do not publish a document unless all three pass.

## Source compatibility versus semantic compatibility

A parser can accept a file without preserving its intended structure. For that reason, compatibility fixtures assert ordered title fields and normalised elements rather than merely checking for a thrown exception. Corpus commands additionally treat error-severity diagnostics as failures.

The adapter contains small compatibility transforms for known `fountain-js` edge cases: boneyards, standalone multiline notes, transition false positives with trailing spaces, and malformed dual dialogue. These transforms are adapter responsibilities, not changes to the source document and not claims about upstream behaviour.

## FDX scope

The strict exporter profile intentionally has a small root model: one `Content`, optional `TitlePage`, and optional `Cast`. It does not attempt to reproduce Final Draft's large vendor-specific settings preamble. Third-party FDX documents may require a separate, more permissive interoperability schema.

No FDX mapping is allowed to invent missing metadata. In particular:

- Do not fabricate pagination or scene lengths.
- Do not turn boneyards into visible action or cast metadata.
- Do not pretend arbitrary Fountain sections are portable Final Draft outlines.
- Do not claim that italic dialogue is a lossless lyric representation.
- Do not claim that FDX TitlePage display paragraphs preserve original Fountain keys.

## Package boundaries

`src/model.ts` defines the public AST. `src/richtext.ts` handles inline styles and note offsets. `src/adapters/` contains parser-specific code. `src/fdx.ts` contains only FDX mapping and loss reporting. `src/validate.ts` handles JSON Schema. `src/xml-validate.ts` handles WASM XSD and Python/lxml validation. `src/cli.ts` is a thin command layer.

The Blackadder profile contains project-specific metadata conventions only. No Blackadder transcript is needed by, or included in, this package.
