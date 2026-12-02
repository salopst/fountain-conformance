# Torture files

The `torture/` directory contains small, standalone pathological Fountain inputs. `torture/manifest.json` defines expected elements and diagnostics. These files are intended to expose parser differences, not to make every parser return the same result.

| File | Purpose |
| --- | --- |
| `dialogue-two-space-gap.fountain` | Intentional two-space blank line inside dialogue |
| `unterminated-emphasis.fountain` | Unmatched emphasis delimiter remains literal |
| `nested-emphasis.fountain` | Nested italic/bold closing order |
| `lone-tilde.fountain` | Nonstandard lone-tilde stanza separator |
| `unclosed-boneyard.fountain` | Unbalanced boneyard delimiters |
| `unclosed-note.fountain` | Unbalanced note delimiters |
| `dual-missing-right.fountain` | Dual-dialogue caret without a complete second speech |
| `boneyard-across-dialogue.fountain` | Boneyard splitting a speech |
| `title-colon-value.fountain` | Colons within title metadata values |
| `scene-empty-number.fountain` | Empty `#...#` scene number |
| `utf8-combining.fountain` | Combining diacritic preservation |
| `note-two-space-gap.fountain` | Intentional two-space blank line inside a note |

With the patched `fountain-js` adapter, all 12 manifest expectations pass. The corpus command then checks error-severity diagnostics and intentionally reports eight clean files and four failures: unclosed boneyard, unclosed note, invalid dual dialogue, and empty scene number. That distinction is important: a parser can produce a structurally valid AST while still reporting invalid source.

Run:

```sh
npx tsx src/cli.ts run --adapter /absolute/path/to/fountain-js/dist/index.js
npx tsx src/cli.ts corpus --adapter /absolute/path/to/fountain-js/dist/index.js torture --fdx
```

The second command also requires every exported FDX document to pass XSD, RELAX NG, and Schematron validation.
