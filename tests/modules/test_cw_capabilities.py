from __future__ import annotations

import unittest
from pathlib import Path

from cw_oracle import CW_PROPERTY_TYPES

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def text(name: str) -> str:
    return (STATIC / name).read_text(encoding="utf-8")


class CWCapabilityTests(unittest.TestCase):
    def authoring_evidence(self) -> dict[str, bool]:
        shell = text("ui_shell.js")
        app = text("app.js")
        links = text("link_authoring.js")
        entity = text("entity_editor.js")
        event = text("event_rule_editor.js")
        abstractions = text("abstraction_library.js")
        return {
            "mount": "mountPublishedAbstraction" in abstractions and "property_type_ref: 'mount'" in abstractions,
            "link": "id: 'addLink'" in shell and "createBatchLinks" in links and "property_type_ref: 'link'" in links,
            "event": "id: 'addEvent'" in shell and "property_type_ref:'event'" in app.replace(" ", ""),
            "effect": "createEventRuleEffect" in event and "property_type_ref: 'effect'" in event,
            "data": all(token in entity for token in ["createDataProperty", "property_type_ref: 'data'", "data_type_ref"]),
            "function": all(token in entity for token in ["createFunctionProperty", "property_type_ref: 'function'", "function_type_ref", "input_refs", "output_refs"]),
        }

    def test_every_cw_property_primitive_has_explicit_normal_authoring_path(self):
        evidence = self.authoring_evidence()
        self.assertEqual(set(evidence), CW_PROPERTY_TYPES)
        missing = sorted(property_type for property_type, available in evidence.items() if not available)
        self.assertFalse(missing, "CW authoring capability missing for: " + ", ".join(missing))

    def test_entity_type_authoring_uses_nodetypes_registry(self):
        shell = text("ui_shell.js")
        dialog = text("entity_create_dialog.js")
        app = text("app.js")
        entity = text("entity_editor.js")
        self.assertIn("id: 'newEntityType'", dialog)
        self.assertIn("id: 'entityType'", shell)
        self.assertIn("assertWorkspace().node_types", app)
        self.assertIn("ui.option('','None')", app)
        self.assertIn("entity_type_ref:entityTypeRef", app)
        self.assertIn("entity.entity_type_ref = typeRef || null", entity)
        self.assertNotIn("RULESET_TYPE", entity)

    def test_add_entity_dialog_is_minimal_and_description_is_optional(self):
        dialog = text("entity_create_dialog.js")
        for token in ["id: 'newEntityName'", "id: 'newEntityType'", "id: 'newEntityDescription'", "id: 'createEntity'"]:
            self.assertIn(token, dialog)
        self.assertLess(dialog.index("ui.row([cancel, add]"), dialog.index("ui.field('Description'"))
        self.assertNotIn("property", dialog.lower())
        self.assertNotIn("ruleset", dialog.lower())

    def test_entity_dialog_uses_shared_sdom_primitives(self):
        html = text("structure.html")
        bootstrap = text("bootstrap.js")
        dialog = text("entity_create_dialog.js")
        sdom = text("sdom.js")
        webgui = text("webgui/index.js")
        self.assertIn('<script type="module" src="/static/bootstrap.js"></script>', html)
        self.assertIn("import { SDOM, S3D } from './webgui/index.js';", bootstrap)
        self.assertIn("'./entity_create_dialog.js'", bootstrap)
        self.assertIn("export { SDOM } from '../sdom.js';", webgui)
        self.assertNotIn("globalThis.SDOM", sdom)
        self.assertIn("globalThis.SDOM = SDOM", bootstrap)
        for primitive in ["ui.input", "ui.select", "ui.button", "ui.textarea", "ui.field", "ui.row", "ui.dialog", "ui.mount"]:
            self.assertIn(primitive, dialog)
        self.assertNotIn("document.createElement", dialog)

    def test_data_and_function_authoring_is_create_edit_delete_not_create_only(self):
        entity = text("entity_editor.js")
        for token in ["createDataProperty", "createFunctionProperty", "renderAuthoredPropertyRow", "deleteCanonicalProperty", "normalizeCanonicalRefList"]:
            self.assertIn(token, entity)
        self.assertIn("property.value.data_type_ref = value", entity)
        self.assertIn("property.value.function_type_ref = value", entity)
        self.assertIn("property.value[field] = values", entity)

    def test_data_and_function_authoring_resolves_ruleset_by_property_type_without_guessing(self):
        entity = text("entity_editor.js")
        body = entity.split("function propertyRulesetForAuthoring", 1)[1].split("function canonicalReferencesTo", 1)[0]
        self.assertIn("ruleset.property_type_ref === propertyTypeRef", body)
        self.assertIn("matches.length !== 1", body)
        self.assertNotIn("RULESET_DATA", body)
        self.assertNotIn("RULESET_FUNCTION", body)

    def test_property_delete_refuses_to_break_canonical_references(self):
        entity = text("entity_editor.js")
        refs = entity.split("function canonicalReferencesTo", 1)[1].split("function deleteCanonicalProperty", 1)[0]
        delete = entity.split("function deleteCanonicalProperty", 1)[1].split("function normalizeCanonicalRefList", 1)[0]
        self.assertIn("parent_ref", refs)
        self.assertIn("child_ref", refs)
        self.assertIn("input_refs", refs)
        self.assertIn("output_refs", refs)
        self.assertIn("if (references.length)", delete)
        self.assertIn("cannot delete", delete)

    def test_function_io_requires_resolvable_canonical_identities(self):
        entity = text("entity_editor.js")
        body = entity.split("function normalizeCanonicalRefList", 1)[1].split("function createDataProperty", 1)[0]
        self.assertIn("canonicalIndex()", body)
        self.assertIn("unresolved", body)
        self.assertIn("throw new Error", body)

    def test_event_effect_authoring_uses_ruleset_roles_not_hardcoded_endpoint_guessing(self):
        event = text("event_rule_editor.js")
        self.assertIn("eventRuleEndpointField", event)
        self.assertIn("ruleset.semantic_roles", event)
        self.assertIn("createEventRuleLink", event)
        self.assertIn("createEventRuleEffect", event)

    def test_mount_authoring_creates_reference_not_embedded_abstraction_copy(self):
        abstractions = text("abstraction_library.js")
        mount_body = abstractions.split("function mountPublishedAbstraction", 1)[1].split("window.addEventListener", 1)[0]
        self.assertIn("abstraction_ref: abstractionRef", mount_body)
        self.assertNotIn("entities:", mount_body)
        self.assertNotIn("rulesets:", mount_body)

    def test_no_authoring_feature_requires_raw_json_as_only_semantic_editor(self):
        html = text("structure.html")
        self.assertNotIn("Edit workspace JSON", html)
        self.assertNotIn("Raw canonical JSON", html)


if __name__ == "__main__":
    unittest.main()
