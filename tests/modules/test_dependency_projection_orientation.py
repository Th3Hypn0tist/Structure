from __future__ import annotations

import unittest
from pathlib import Path

from server.starting_scene import starting_entities


class DependencyProjectionOrientationTests(unittest.TestCase):
    def test_starting_scene_places_dependencies_above_dependents(self):
        entities = starting_entities()
        by_id = {entity["id"]: entity for entity in entities}
        dependencies = []
        for owner in entities:
            for prop in owner.get("properties", []):
                if prop.get("property_type_ref") != "link":
                    continue
                value = prop.get("value") or {}
                if value.get("link_type_ref") != "dependency":
                    continue
                dependency = by_id[value["parent_ref"]]
                dependent = by_id[value["child_ref"]]
                dependencies.append((dependency["id"], dependent["id"]))
                self.assertGreater(
                    dependency["position"][1],
                    dependent["position"][1],
                    f"dependency {dependency['id']} must project above dependent {dependent['id']}",
                )
        self.assertEqual(
            set(dependencies),
            {
                ("#FILE:content.json", "#FILE:renderer.js"),
                ("#FILE:style.css", "#FILE:renderer.js"),
                ("#FILE:renderer.js", "#FILE:index.html"),
            },
        )

    def test_structuretree_renderer_projects_dependency_flow_provider_to_dependent(self):
        root = Path(__file__).resolve().parents[2]
        renderer = (root / "static" / "repository_projection_renderer.js").read_text(encoding="utf-8")
        direction = renderer.split("function projectedLinkDirection(link)", 1)[1].split("function resolvableSharedLink", 1)[0]
        self.assertNotIn("link.link_kind === 'dependency'", direction)
        self.assertIn("sourceId: link.source_projection_id", direction)
        self.assertIn("targetId: link.target_projection_id", direction)

        visual_refs = renderer.split("function canonicalVisualRefs(link, record)", 1)[1].split("function buildRenderState", 1)[0]
        self.assertIn("sourceRef: record.parent_ref", visual_refs)
        self.assertIn("targetRef: record.child_ref", visual_refs)

        language = (root / "static" / "projection_language.js").read_text(encoding="utf-8")
        sockets = language.split("function typedSocketRows(nodes, links, linkDirection)", 1)[1].split("function structuralFlowRadius", 1)[0]
        self.assertIn("group(direction.sourceId).top.add", sockets)
        self.assertIn("group(direction.targetId).bottom.add", sockets)

    def test_workspace_renderer_projects_dependency_flow_provider_to_dependent(self):
        root = Path(__file__).resolve().parents[2]
        projection = (root / "static" / "link_projection.js").read_text(encoding="utf-8")
        direction = projection.split("function structuralLinkDirection(property)", 1)[1].split("function linkProjectionRgb", 1)[0]
        self.assertIn("value.link_type_ref === 'dependency'", direction)
        self.assertIn("sourceRef: value.parent_ref", direction)
        self.assertIn("targetRef: value.child_ref", direction)


if __name__ == "__main__":
    unittest.main()
