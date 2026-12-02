import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
validate_module = importlib.util.spec_from_file_location("fdx_validate", ROOT / "xml" / "validate.py")
assert validate_module and validate_module.loader
fdx_validate = importlib.util.module_from_spec(validate_module)
validate_module.loader.exec_module(fdx_validate)


class FdxValidationTests(unittest.TestCase):
    def validate(self, path: Path):
        return fdx_validate.validate_document(
            path,
            ROOT / "schemas" / "fdx-core.xsd",
            ROOT / "schemas" / "fdx-core.rng",
            ROOT / "schemas" / "fdx-conformance.sch",
        )

    def test_valid_fixture_passes_all_three_schemas(self):
        valid, results = self.validate(ROOT / "fixtures" / "fdx" / "valid" / "minimal.fdx")
        self.assertTrue(valid, results)
        self.assertEqual([result["kind"] for result in results], ["xsd", "relaxng", "schematron"])

    def test_semantic_and_grammar_failures_are_rejected(self):
        for name in ("scene-number-on-action.fdx", "dual-missing-right.fdx", "style-order.fdx"):
            with self.subTest(name=name):
                valid, results = self.validate(ROOT / "fixtures" / "fdx" / "invalid" / name)
                self.assertFalse(valid, results)

    def test_doctype_is_rejected_before_entity_processing(self):
        valid, results = self.validate(ROOT / "fixtures" / "fdx" / "invalid" / "doctype.fdx")
        self.assertFalse(valid)
        self.assertEqual(results[0]["kind"], "security")


if __name__ == "__main__":
    unittest.main()
