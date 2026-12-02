# Licensing and provenance

## Project code and fixtures

The package is distributed under the MIT License in `LICENSE`. Core schemas, adapter code, exporter code, and neutral fixtures are original work unless explicitly stated otherwise.

## References consulted

| Reference | Use | Licence boundary |
| --- | --- | --- |
| [Fountain syntax](https://fountain.io/syntax/) | Normative Fountain 1.1 constructs and examples | Syntax is referenced; screenplay downloads are not bundled. |
| [`jonnygreenwald/fountain-js`](https://github.com/jonnygreenwald/fountain-js) | Optional parser adapter and compatibility reports | MIT. The optional patched fork retains the upstream licence and copyright. |
| [`rnkn/fountain-mode`](https://github.com/rnkn/fountain-mode) | Semantic Fountain 1.1 checklist and editor edge cases | GPL-3.0. No source code or substantial expression copied; see `emacs-consultation.md`. |
| [`vilcans/screenplain` FDX exporter](https://github.com/vilcans/screenplain/blob/master/screenplain/export/fdx.py) | Minimal root/paragraph structure, dual dialogue, styles, and line-break semantics | MIT. Semantics reviewed; no source code copied. |
| [`ifrost/afterwriting-labs`](https://github.com/ifrost/afterwriting-labs) | FDX note, summary, title-page, and import-behaviour evidence | MIT. Fixtures and implementation are referenced, not bundled. |
| [`rsdoiel/fdx`](https://github.com/rsdoiel/fdx) | Existence check for another FDX mapping and scene/boneyard discussion | AGPL-3.0. No source code or content copied. |
| Public Final Draft examples | Empirical structure and optional metadata inspection | Not screenplay content and not redistributed in this package. |

No Blackadder episode transcript, Big Fish screenplay, Brick & Steel screenplay, or other third-party screenplay text is included.

## Trademarks and standards

Final Draft is referenced only to describe interoperability with its XML document format. No endorsement or official certification is implied. The FDX schemas in this repository are independent empirical profiles.

## Contributors

Keep this file updated when adding a new reference implementation, schema vocabulary, or external fixture. Record both the licence and whether the use was semantic consultation, data inspection, copied permissively licensed material, or original implementation.
