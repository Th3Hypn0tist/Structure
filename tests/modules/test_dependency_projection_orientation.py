from __future__ import annotations

import unittest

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
                ("JSON_SOURCE", "RENDERER"),
                ("CSS_TEMPLATE", "RENDERER"),
                ("RENDERER", "HTML_OUTPUT"),
            },
        )

    def test_structuretree_renderer_preserves_dependent_to_dependency_direction(self):
        source = (
            __import__("pathlib").Path(__file__).resolve().parents[2]
            / "static"
            / "repository_projection_renderer.js"
        ).read_text(encoding="utf-8")
        direction = source.split("function projectedLinkDirection(link)", 1)[1].split("function resolvableSharedLink", 1)[0]
        self.assertIn("sourceId: link.source_projection_id", direction)
        self.assertIn("targetId: link.target_projection_id", direction)
        self.assertIn("dependent OUT/top", direction)
        self.assertIn("dependency IN/bottom", direction)
        self.assertNotIn("sourceId: link.target_projection_id", direction)


if __name__ == "__main__":
    unittest.main()
