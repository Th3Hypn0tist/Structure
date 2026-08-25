from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (ROOT / "static" / "link_authoring.js").read_text(encoding="utf-8")
UI_CONTROLLER = (ROOT / "static" / "ui_controller.js").read_text(encoding="utf-8")
SCENE_INTERACTION = (ROOT / "static" / "scene_interaction.js").read_text(encoding="utf-8")
BOOTSTRAP = (ROOT / "static" / "bootstrap.js").read_text(encoding="utf-8")
APP = (ROOT / "app.py").read_text(encoding="utf-8")


class LinkAuthoringTests(unittest.TestCase):
    def test_link_selection_is_runtime_only(self):
        self.assertIn("selectedLinks: new Set()", SOURCE)
        self.assertIn("function toggleSelectedLink(ref)", SOURCE)
        self.assertNotIn("assertWorkspace().selectedLinks", SOURCE)
        self.assertNotIn('"selectedLinks"', APP)

    def test_add_link_is_enabled_for_any_nonempty_entity_selection(self):
        self.assertIn("$('#addLink').disabled = state.selected.size === 0", UI_CONTROLLER)
        self.assertIn("beginBatchLinkCreation", SOURCE)
        self.assertIn("linkAuthoring.sourceRefs = [...state.selected]", SOURCE)

    def test_batch_creation_preflights_all_links_before_mutation(self):
        block = SOURCE.split("function createBatchLinks(rulesetRef)", 1)[1].split("function populateCanonicalSelect", 1)[0]
        self.assertIn("preflightLinkDrafts(drafts)", block)
        self.assertLess(block.index("preflightLinkDrafts(drafts)"), block.index("owner.properties.push(draft)"))

    def test_batch_edit_preflights_all_drafts_before_commit(self):
        block = SOURCE.split("function applyLinkBatchEdit()", 1)[1].split("function deleteSelectedLinksBatch", 1)[0]
        self.assertIn("preflightLinkDrafts", block)
        self.assertIn("commitLinkDraft", block)
        self.assertLess(block.index("preflightLinkDrafts"), block.index("commitLinkDraft"))

    def test_batch_editor_supports_type_source_target_and_delete(self):
        for token in ["linkBatchType", "linkBatchTarget", "linkBatchSource", "deleteLinkBatch", "applyLinkBatchEdit"]:
            self.assertIn(token, SOURCE)

    def test_mixed_values_are_not_silently_overwritten(self):
        self.assertIn("commonSelectedValue", SOURCE)
        self.assertIn("mixed / keep current", SOURCE)
        self.assertIn("dataset.dirty", SOURCE)

    def test_link_authoring_has_one_explicit_integration_contract(self):
        self.assertIn("export const StructureLinkAuthoring = Object.freeze", SOURCE)
        self.assertIn("registerService('linkAuthoring', StructureLinkAuthoring)", SOURCE)
        self.assertIn("maybeService('linkAuthoring', 'openTypePopup')", SCENE_INTERACTION)
        self.assertIn("maybeService('linkAuthoring', 'resetCreation')", UI_CONTROLLER)
        self.assertNotIn("window.StructureLinkAuthoring", SOURCE + UI_CONTROLLER + SCENE_INTERACTION)
        for legacy in ("openLinkTypePopup =", "createLink =", "updateButtons = function", "inspect = function", "clearLink = function"):
            self.assertNotIn(legacy, SOURCE)

    def test_link_authoring_is_native_module_and_served(self):
        self.assertIn("SDOM, state, $, status", SOURCE)
        self.assertIn("import { StructureCanonicalDeletion } from './canonical_deletion.js';", SOURCE)
        self.assertIn("import './link_authoring.js';", BOOTSTRAP)
        self.assertNotIn('CLASSIC_MODULES', BOOTSTRAP)
        self.assertIn('path.startswith("/static/")', APP)
        self.assertTrue((ROOT / 'static' / 'link_authoring.js').is_file())


if __name__ == "__main__":
    unittest.main()
