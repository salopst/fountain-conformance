# FDX mapping and loss policy

FDX is Final Draft XML, not Fountain wrapped in XML. This package implements an independent empirical exporter profile. It does not claim Final Draft certification.

| Fountain construct | FDX representation | Status |
| --- | --- | --- |
| Scene heading | `Paragraph Type="Scene Heading"` | Semantic text preserved |
| Scene number | `Paragraph/@Number` | Lossless as data; display options are separate |
| Scene-associated synopsis | `SceneProperties/Summary/Paragraph` | Supported |
| Standalone/section synopsis | No portable association | Warning and omission |
| Action | `Paragraph Type="Action"` | Forcing marker and some source whitespace are not preserved |
| Character | `Paragraph Type="Character"` | Supported |
| Dialogue | `Paragraph Type="Dialogue"` | Supported |
| Parenthetical | `Paragraph Type="Parenthetical"` | Supported |
| Dual dialogue | Untyped outer `Paragraph` with `DualDialogue` and two speech sequences | Supported |
| Transition | `Paragraph Type="Transition"` | Forcing `>` is removed |
| Centered text | `Paragraph Type="Action" Alignment="Center"` | Supported |
| Page break | `StartsNewPage="Yes"` on the following meaningful paragraph | Supported |
| Bold, italic, underline | Segmented `Text` runs with canonical `Style` combinations | Supported |
| Inline note | `ScriptNote` attached to the containing paragraph | Body preserved; exact inline offset is approximate |
| Standalone note | `General` paragraph with `ScriptNote` | Body preserved; attachment policy is explicit |
| Lyrics | Italic `Dialogue` within a speech, italic `Action` otherwise | Lossy; lyric marker/semantics are reported |
| Section | No established portable arbitrary-depth mapping | Warning and omission |
| Boneyard | No standard FDX equivalent | Warning with character count; omitted from visible content |
| Dramatis Personae/credits boneyards | Not equivalent to `Cast/Member` | Not silently converted |
| Title metadata | Display paragraphs in `TitlePage/Content` | Displayable but original keys are not lossless |
| Custom/repeated title keys | No keyed standard representation | Warning and omission |
| Unknown parser tokens | Export fails unless an explicit mapping is added | Fail loudly |

## Text and styles

Adjacent `Text` runs are concatenated exactly; no spaces are inserted between them. Style combinations use canonical `Bold`, `Italic`, `Underline` ordering joined with `+`. UTF-8 text, punctuation, combining diacritics, and inline whitespace are preserved. XML-sensitive characters are escaped.

## Scenes

The exporter does not invent `Length` or `Page` values. It writes scene numbers on `Paragraph/@Number` and does not derive them from arbitrary visible heading text without an explicit adapter decision.

## Notes

The direct `ScriptNote` form is used for compatibility with the smallest demonstrated public examples. It is not a claim that this is the only valid note serialization. Exact character-offset preservation is not promised.

## Lyrics and outlines

The conservative lyric fallback is italic dialogue/action with a loss warning. A `Singing`-based vendor profile should be considered only after Final Draft and Fade In round-trip tests. Arbitrarily nested Fountain sections are not mapped to Final Draft outlines without evidence for a stable association.

## Boneyards and custom metadata

Omission from visible content is never silent: the export result includes a structured warning and the omitted character count. Applications needing lossless archival metadata must retain the original Fountain or a structured sidecar.
