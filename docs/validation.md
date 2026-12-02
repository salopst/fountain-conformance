# Validation layers

## 1. Fountain conformance

Raw `.fountain` is not XML and cannot be validated by an XML Schema. A parser adapter and executable fixtures establish element structure and expected errors. JSON Schema then validates the normalised AST and report data.

This is the primary test of whether a parser understood the source.

## 2. XSD 1.0

`schemas/fdx-core.xsd` provides broad, well-supported structural validation for the independent FDX exporter profile. It defines root structure, paragraph types, text runs, dual dialogue, scene summaries, note containers, and common attributes.

`xmllint-wasm` runs this validation in Node.js without native modules. Python/lxml independently validates the same XSD.

XSD 1.0 is deliberately used instead of XSD 1.1 assertions. Co-constraints belong in Schematron, keeping the XSD usable across older academic and enterprise XML toolchains.

## 3. RELAX NG

`schemas/fdx-core.rng` expresses the same grammar in RELAX NG XML syntax. Its interleave model is often easier to read and extend than XSD 1.0 for mixed paragraph content. RELAX NG remains familiar in TEI and other humanities XML workflows.

Validation uses `lxml.etree.RelaxNG`.

## 4. Schematron

`schemas/fdx-conformance.sch` checks semantic co-constraints that are awkward or impossible in the grammars, including:

- scene numbers only on scene headings;
- agreement between alternative scene-number locations;
- dual-dialogue speaker and dialogue structure;
- note and summary cardinality;
- canonical style combinations;
- valid `StartsNewPage` values;
- restricted contexts for untyped paragraphs.

The preferred engine is `lxml.etree.Schematron`. Some older libxml2/libxslt combinations fail even on minimal Schematron documents. `xml/validate.py` therefore includes an explicitly documented XPath-1 fallback for this schema's assertion subset. It applies each rule context throughout the document and reports failed assertions; it does not pretend to implement every Schematron feature.

## 5. Security and application acceptance

The Python validator disables entity resolution and network access and rejects `DOCTYPE` before validation. XML well-formedness and schema validity do not establish Final Draft acceptance, correct pagination, or semantic fidelity. Test exported files in the target applications as well.

## Why not SGML/DTD as the new default?

SGML and DTDs remain relevant in publishing and academic collections, but a new interoperability package gains little from making them the primary contract. XSD, RELAX NG, and Schematron provide complementary structural and semantic checks while remaining compatible with modern XML tooling. A legacy DTD can be added later if a concrete consuming application requires it.
