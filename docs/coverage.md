# Fountain 1.1 coverage

The machine-readable source of truth is `profiles/fountain-1.1.json`. `npm run validate` rejects required features with no fixtures and fixture IDs that do not exist.

| Area | Representative coverage |
| --- | --- |
| Title page | Recommended fields, multiline values, custom nested fields, repeated credits, colons in values |
| Scene headings | Standard prefixes, forced headings, leading ellipses, empty/variant scene numbers |
| Action | Forced uppercase action, indentation, uppercase/note boundary traps |
| Character | Single-letter and forced numeric cues |
| Dialogue | Parentheticals, blank-line termination, intentional two-space gaps |
| Dual dialogue | Basic and parenthesised speeches; malformed missing speech |
| Lyrics | Standalone lyrics, lyrics immediately after a character cue, nonstandard lone tilde |
| Transitions | Automatic, forced, and trailing-space false positives |
| Centered text | Spaced and unspaced delimiter handling through the adapter |
| Emphasis | Italic, bold, underline, combined/nested emphasis, escapes, unterminated markup |
| Page breaks | Explicit `===` and following-paragraph FDX mapping |
| Notes | Inline, standalone, multiline, intentional gaps, unclosed notes |
| Boneyards | Multiline blocks, dialogue interruption, unclosed blocks |
| Sections and synopses | Section depth, scene summaries, standalone association loss |
| Unicode | Precomposed and combining diacritics |
| Error handling | Title-looking body text, malformed delimiters, invalid dual dialogue, unknown tokens |
| FDX | Root/paragraph structure, styles, dual dialogue, summaries, notes, alignment, page starts, invalid co-constraints, forbidden DOCTYPE |

Feature complete here means that every official Fountain 1.1 construct has executable coverage. It does not mean every parser passes every fixture, that all proprietary Final Draft features are modelled, or that the strict exporter schema accepts every third-party FDX document.
