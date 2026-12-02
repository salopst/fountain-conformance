# Consultation of `rnkn/fountain-mode`

## Reference examined

The semantic review used [`rnkn/fountain-mode`](https://github.com/rnkn/fountain-mode) at commit [`74ddc5a783e8204beeda3343ea6725a3c198f4bc`](https://github.com/rnkn/fountain-mode/commit/74ddc5a783e8204beeda3343ea6725a3c198f4bc), whose source identifies itself as version 3.8.0. The repository advertises support for the Fountain 1.1 specification.

Reviewed areas included its syntax expressions, context-sensitive element matching, metadata and dual-dialogue handling, scene-number behaviour, and export documentation. The official [Fountain syntax](https://fountain.io/syntax/) remains the normative reference for core fixtures; configurable editor behaviour and implementation quirks do not automatically become vendor-neutral requirements.

## What it provides—and does not provide

`fountain-mode` is a substantial Emacs editing and pagination implementation, not a complete public parser-conformance suite. It supports Fountain 1.1 editing and exports to PostScript/PDF through troff. The inspected repository does not provide an FDX exporter or a ready-made cross-parser fixture suite.

Accordingly, the FDX mapping in this package was researched separately from permissively licensed FDX implementations and public document examples.

## Licence boundary

`fountain-mode` is GPL-3.0 licensed. This project consults its behaviour and public documentation semantically; no Emacs Lisp source, substantial expression, test content, or screenplay text is copied into the MIT package. The feature checklist and neutral fixtures are original work.

This note is provenance documentation, not a legal determination. Distributors should retain it with the project’s other licensing notes.
