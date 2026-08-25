from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (ROOT / "static" / "browser_tests.js").read_text(encoding="utf-8")
INTERACTION = (ROOT / "static" / "scene_interaction.js").read_text(encoding="utf-8")
BOOTSTRAP = (ROOT / "static" / "bootstrap.js").read_text(encoding="utf-8")
WORKFLOW = (ROOT / ".github" / "workflows" / "structure-tests.yml").read_text(encoding="utf-8")


class BrowserTestSettingsTests(unittest.TestCase):
    def test_browser_tests_are_a_native_module_in_the_single_graph(self):
        self.assertIn("import './browser_tests.js'", BOOTSTRAP)
        self.assertIn("export const StructureBrowserTests", SOURCE)
        self.assertNotIn("createElement", SOURCE)

    def test_settings_owns_the_entry_and_results_open_in_a_dialog(self):
        self.assertIn("document.querySelector('#settings')", SOURCE)
        self.assertIn("id: 'browserTestsSettings'", SOURCE)
        self.assertIn("id: 'runBrowserTests'", SOURCE)
        self.assertIn("id: 'browserTestsDialog'", SOURCE)
        self.assertIn("id: 'browserTestResults'", SOURCE)
        self.assertIn("aria-live", SOURCE)

    def test_tests_run_in_an_isolated_structure_instance(self):
        self.assertIn("SDOM.h('iframe'", SOURCE)
        self.assertIn("event.source !== frame.contentWindow", SOURCE)
        self.assertIn("event.origin !== location.origin", SOURCE)
        self.assertIn("await loadStartingScene()", SOURCE)
        self.assertIn("frame.remove()", SOURCE)

    def test_native_suite_covers_the_required_interaction_flows(self):
        for contract in (
            "Scene, text and dependency projection",
            "Click and modifier selection",
            "Ctrl-drag box selection",
            "Orbit, pan, wheel and keyboard camera controls",
            "X gizmo drag",
        ):
            self.assertIn(contract, SOURCE)
        self.assertIn("new MouseEvent", SOURCE)
        self.assertIn("new WheelEvent", SOURCE)
        self.assertIn("new KeyboardEvent", SOURCE)
        self.assertIn("updateKeyboardCamera(.05)", SOURCE)

    def test_keyboard_camera_step_is_testable_without_frame_scheduler_timing(self):
        self.assertIn("function updateKeyboardCamera(dt)", INTERACTION)
        tick = INTERACTION.split("function tick(time)", 1)[1]
        self.assertIn("updateKeyboardCamera(dt)", tick)
        self.assertIn("requestAnimationFrame(tick)", tick)

    def test_playwright_and_npm_are_not_part_of_the_test_boundary(self):
        for path in ("package.json", "package-lock.json", "playwright.config.js"):
            self.assertFalse((ROOT / path).exists(), path)
        self.assertFalse((ROOT / "tests" / "browser" / "structure-interaction.spec.js").exists())
        self.assertNotIn("npm", WORKFLOW)
        self.assertNotIn("playwright", WORKFLOW.lower())


if __name__ == "__main__":
    unittest.main()
