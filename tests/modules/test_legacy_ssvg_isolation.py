from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
LEGACY = STATIC / "legacy" / "ssvg"

class LegacySsvgIsolationTests(unittest.TestCase):
    def test_archive_code_is_contained_in_legacy_directory(self):
        for filename in ("import.js", "export.js", "cw_svg_codec.js"):
            self.assertTrue((LEGACY / filename).is_file(), filename)
            self.assertFalse((STATIC / "ssvg" / "core" / filename).exists(), filename)

    def test_active_javascript_never_imports_legacy_archive(self):
        for source in STATIC.rglob("*.js"):
            if LEGACY in source.parents:
                continue
            text = source.read_text(encoding="utf-8")
            with self.subTest(source=str(source.relative_to(ROOT))):
                self.assertNotIn("legacy/ssvg/", text)
                self.assertNotIn("/ssvg/core/export.js", text)
                self.assertNotIn("/ssvg/core/import.js", text)
                self.assertNotIn("/ssvg/core/cw_svg_codec.js", text)

    def test_shared_zip_transport_is_not_owned_by_ssvg(self):
        for filename in ("zip_store.js", "zip_reader.js"):
            self.assertTrue((STATIC / "core" / filename).is_file(), filename)
            self.assertFalse((STATIC / "ssvg" / "core" / filename).exists(), filename)

        surface = (STATIC / "surfaces" / "ssvg2d.js").read_text(encoding="utf-8")
        self.assertIn("../core/zip_reader.js", surface)
        self.assertIn("../core/cw_package.js", surface)
        self.assertNotIn("ssvg/core/zip_reader.js", surface)

    def test_cw_save_stays_and_obsolete_ssvg_export_is_absent(self):
        editor = (STATIC / "ssvg" / "editor.js").read_text(encoding="utf-8")
        surface = (STATIC / "surfaces" / "ssvg2d.js").read_text(encoding="utf-8")
        self.assertNotIn("exportSsvg", editor)
        self.assertNotIn("downloadCurrentWorkspacePackage", editor)
        self.assertIn("exportCurrentCw", surface)
        self.assertIn("/api/cw/export", surface)

if __name__ == "__main__":
    unittest.main()
