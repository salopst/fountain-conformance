#!/usr/bin/env python3
"""Validate FDX with XSD, RELAX NG, and Schematron using lxml."""

import argparse
import json
import sys
from pathlib import Path

from lxml import etree

SCHEMATRON_NS = "http://purl.oclc.org/dsdl/schematron"


def validate_schematron_xpath(schema_document: etree._ElementTree, document: etree._ElementTree) -> tuple[bool, list[str]]:
    """Evaluate the XPath-1 Schematron subset used by fdx-conformance.sch.

    Some older libxslt builds fail even on minimal Schematron documents. This
    fallback evaluates each rule context and assertion directly with lxml's
    XPath engine. It intentionally supports assert rules only.
    """
    errors: list[str] = []
    for rule in schema_document.findall(f".//{{{SCHEMATRON_NS}}}rule"):
        context = rule.get("context", "")
        for node in document.xpath(f".//{context}"):
            for assertion in rule.findall(f"{{{SCHEMATRON_NS}}}assert"):
                try:
                    valid = bool(node.xpath(assertion.get("test", "")))
                except etree.XPathError as error:
                    valid = False
                    message = f"{context}: invalid XPath assertion: {error}"
                    errors.append(message)
                    continue
                if not valid:
                    errors.append(f"{context}: {assertion.text}")
    return not errors, errors


def validate_document(document_path: Path, xsd: Path | None, rng: Path | None, schematron: Path | None) -> tuple[bool, list[dict]]:
    results: list[dict] = []
    try:
        parser = etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False)
        document = etree.parse(str(document_path), parser)
        doctype = document.docinfo.doctype or ""
        if doctype.strip():
            return False, [{"kind": "security", "valid": False, "errors": ["DOCTYPE is forbidden in the FDX conformance profile."]}]
    except (etree.XMLSyntaxError, OSError) as error:
        return False, [{"kind": "xml", "valid": False, "errors": [str(error)]}]

    for kind, schema_path in (("xsd", xsd), ("relaxng", rng), ("schematron", schematron)):
        if schema_path is None:
            continue
        try:
            schema_document = etree.parse(str(schema_path))
            if kind == "xsd":
                validator = etree.XMLSchema(schema_document)
            elif kind == "relaxng":
                validator = etree.RelaxNG(schema_document)
            else:
                try:
                    validator = etree.Schematron(schema_document)
                    valid = bool(validator.validate(document))
                    errors = [entry.message for entry in validator.error_log]
                    results.append({"kind": kind, "valid": valid, "errors": errors, "engine": "lxml"})
                    continue
                except etree.SchematronValidateError:
                    valid, errors = validate_schematron_xpath(schema_document, document)
                    results.append({"kind": kind, "valid": valid, "errors": errors, "engine": "xpath-fallback"})
                    continue
            valid = bool(validator.validate(document))
            errors = [entry.message for entry in validator.error_log]
            results.append({"kind": kind, "valid": valid, "errors": errors})
        except (etree.XMLSyntaxError, etree.DocumentInvalid, ValueError) as error:
            results.append({"kind": kind, "valid": False, "errors": [str(error)]})
    return all(result["valid"] for result in results), results


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("document", type=Path)
    parser.add_argument("--xsd", type=Path)
    parser.add_argument("--relaxng", type=Path)
    parser.add_argument("--schematron", type=Path)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if not (args.xsd or args.relaxng or args.schematron):
        parser.error("at least one schema is required")

    valid, results = validate_document(args.document, args.xsd, args.relaxng, args.schematron)
    if args.json:
        print(json.dumps({"valid": valid, "results": results}))
    else:
        for result in results:
            print(f"{result['kind']}: {'PASS' if result['valid'] else 'FAIL'}")
            for error in result["errors"]:
                print(f"  {error}")
    return 0 if valid else 1


if __name__ == "__main__":
    sys.exit(main())
