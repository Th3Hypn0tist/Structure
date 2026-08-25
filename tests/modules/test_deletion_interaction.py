from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DELETION = (ROOT / "static" / "canonical_deletion.js").read_text(encoding="utf-8")
UI_CONTROLLER = (ROOT / "static" / "ui_controller.js").read_text(encoding="utf-8")
EVENT_EDITOR = (ROOT / "static" / "event_rule_editor.js").read_text(encoding="utf-8")
LINKS = (ROOT / "static" / "link_authoring.js").read_text(encoding="utf-8")
BOOTSTRAP = (ROOT / "static" / "bootstrap.js").read_text(encoding="utf-8")
APP = (ROOT / "app.py").read_text(encoding="utf-8")


class CanonicalDeletionInteractionTests(unittest.TestCase):
    def test_deletion_module_is_in_native_graph_and_served(self):
        event_index = BOOTSTRAP.index("'./event_rule_editor.js'")
        deletion_index = BOOTSTRAP.index("'./canonical_deletion.js'")
        link_index = BOOTSTRAP.index("'./link_authoring.js'")
        self.assertLess(deletion_index, link_index)
        self.assertLess(link_index, event_index)
        self.assertIn("import './canonical_deletion.js';", BOOTSTRAP)
        self.assertIn('path.startswith("/static/")', APP)
        self.assertTrue((ROOT / 'static' / 'canonical_deletion.js').is_file())

    def test_entity_deletion_preflights_before_mutating_entities(self):
        body = DELETION.split('function deleteSelectedEntitiesCanonical()', 1)[1].split('export const StructureCanonicalDeletion', 1)[0]
        self.assertLess(body.index('deletionBlockers('), body.index('assertWorkspace().entities ='))
        self.assertIn('if (deletionBlocked(', body)
        self.assertIn('deletionLinkClosure(rootRefs)', body)

    def test_surviving_function_and_coordinate_space_refs_block_deletion(self):
        blockers = DELETION.split('function deletionBlockers(', 1)[1].split('function deletionBlocked', 1)[0]
        self.assertIn('entity.coordinate_space_ref', blockers)
        self.assertIn("['input_refs', 'output_refs']", blockers)
        self.assertIn('deletedRefs.has(ref)', blockers)

    def test_event_deletion_removes_incident_links_only_after_preflight(self):
        body = DELETION.split('function deleteCanonicalEvent(eventRef)', 1)[1].split('function deleteSelectedEntitiesCanonical', 1)[0]
        self.assertIn('deletionLinkClosure(removedPropertyIds)', body)
        self.assertLess(body.index('deletionBlockers('), body.index('record.owner.properties ='))
        self.assertIn('removeCanonicalLinks(linkIds)', body)

    def test_direct_link_delete_does_not_rewrite_other_canonical_semantics(self):
        body = DELETION.split('function deleteCanonicalLink(linkRef)', 1)[1].split('function deleteCanonicalEvent', 1)[0]
        self.assertIn("deletionPropertyRecord(linkRef, 'link')", body)
        self.assertIn('record.owner.properties = record.owner.properties.filter', body)
        self.assertNotIn('coordinate_space_ref =', body)
        self.assertNotIn('input_refs =', body)
        self.assertNotIn('output_refs =', body)

    def test_deletion_service_owns_no_dom_or_cross_module_monkey_patches(self):
        self.assertIn('export const StructureCanonicalDeletion = Object.freeze', DELETION)
        self.assertIn("registerService('deletion', StructureCanonicalDeletion)", DELETION)
        self.assertNotIn('window.StructureCanonicalDeletion', DELETION)
        self.assertNotIn('document.', DELETION)
        self.assertNotIn('createElement', DELETION)
        self.assertNotIn('innerHTML', DELETION)
        self.assertNotIn('deleteSelectedEntities =', DELETION)
        self.assertNotIn('inspect = function', DELETION)
        self.assertNotIn('renderEventRuleSection = function', DELETION)

    def test_ui_delete_actions_call_the_single_canonical_service(self):
        self.assertIn("maybeService('deletion', 'deleteSelectedEntities')", UI_CONTROLLER)
        self.assertIn("maybeService('deletion', 'deleteLink', property.id)", UI_CONTROLLER)
        self.assertIn('StructureCanonicalDeletion.deleteEvent(property.id)', EVENT_EDITOR)
        self.assertIn("import { StructureCanonicalDeletion } from './canonical_deletion.js'", LINKS)
        self.assertIn('StructureCanonicalDeletion.blockers(', LINKS)
        self.assertIn('StructureCanonicalDeletion.removeLinks(', LINKS)
        self.assertNotIn('deletionBlockers(', LINKS)
        self.assertNotIn('removeCanonicalLinks(', LINKS)


if __name__ == '__main__':
    unittest.main()
