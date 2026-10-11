from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"


def source(path: str) -> str:
    return (STATIC / path).read_text(encoding="utf-8")


class SsvgSurfaceTests(unittest.TestCase):
    def test_surface_host_is_generic_registry(self):
        host = source("surfaces/surface_host.js")
        self.assertIn("registerSurface", host)
        self.assertIn("activateSurface", host)
        self.assertIn("deactivate", host)
        self.assertIn("unmountSurface", host)
        self.assertNotIn("if (surfaceId === 'ssvg')", host)
        self.assertNotIn("if (surfaceId === 'cw3d')", host)

    def test_ssvg_core_has_four_primitives(self):
        model = source("ssvg/core/model.js")
        self.assertIn("['frame', 'group', 'item', 'link']", model)
        self.assertIn("function addFrame", model)
        self.assertIn("function addGroup", model)
        self.assertIn("function addItem", model)
        self.assertIn("function addLink", model)

    def test_links_are_item_to_item(self):
        model = source("ssvg/core/model.js")
        self.assertIn("SSVG LINK endpoints must be ITEM records", model)

    def test_frame_supports_horizontal_and_vertical_split(self):
        model = source("ssvg/core/model.js")
        self.assertIn("[null, 'h', 'v']", model)

    def test_move_follows_structurally_derived_containment_tree(self):
        model = source("ssvg/core/model.js")
        self.assertIn("function containmentIndex(document)", model)
        self.assertIn("if (!record.parent_ref) continue;", model)
        self.assertIn("childrenByParent.get(record.parent_ref).push(record.id)", model)
        self.assertIn("function childrenOf(document, parentRef)", model)
        self.assertIn("function translateTree(document, ref, dx, dy)", model)
        self.assertIn("const refs = [ref, ...descendants(document, ref)]", model)
        self.assertIn("if (typeof record.x === 'number') record.x += deltaX", model)
        self.assertIn("if (typeof record.y === 'number') record.y += deltaY", model)

    def test_parent_ref_is_single_containment_truth(self):
        model = source("ssvg/core/model.js")
        self.assertIn("Containment has one source of truth: parent_ref", model)
        self.assertNotIn("children: Array.isArray(values.children)", model)
        self.assertNotIn("attachChild(", model)

    def test_item_move_uses_same_recursive_containment_move(self):
        model = source("ssvg/core/model.js")
        self.assertIn("return translateTree(document, ref, nextX - found.record.x, nextY - found.record.y)", model)

    def test_table_children_cannot_free_move_outside_parent(self):
        model = source("ssvg/core/model.js")
        editor = source("ssvg/editor.js")
        matrix = source("ssvg/projections/matrix.js")
        relations = source("ssvg/projections/relational_schema.js")
        timeline = source("ssvg/projections/timeline.js")
        self.assertIn("function reorderItem(document, ref, targetIndex)", model)
        self.assertIn("layout?.movement === 'reorder_only'", editor)
        self.assertIn("movement: 'reorder_only'", matrix)
        self.assertIn("family: 'table'", matrix)
        self.assertIn("movement: 'reorder_only'", relations)
        self.assertNotIn("movement: 'reorder_only'", timeline)
        self.assertIn("this.updateReorderDrag(event)", editor)

    def test_anchor_double_click_does_not_fall_through_to_canvas_projection_palette(self):
        editor = source("ssvg/editor.js")
        self.assertIn("if (event.target !== this.canvas) return;", editor)
        self.assertIn("if (!drag.started)", editor)
        self.assertIn("Math.hypot(dx, dy) < 4", editor)

    def test_mindmap_anchor_drag_links_or_creates_on_empty_drop(self):
        editor = source("ssvg/editor.js")
        mindmap = source("ssvg/projections/mindmap.js")
        self.assertIn("drag_empty_create: 'node'", mindmap)
        self.assertIn("maxRadius: 14", mindmap)
        self.assertIn("competitionScale: 0.4", mindmap)
        self.assertIn("targeting: rule?.targeting", editor)
        self.assertIn("else if (source && rule?.drag_empty_create)", editor)
        self.assertIn("this.createChildAt(", editor)

    def test_flowchart_anchor_drag_links_or_opens_type_palette(self):
        editor = source("ssvg/editor.js")
        flowchart = source("ssvg/projections/flowchart.js")
        self.assertIn("drag_empty_create: ['process', 'decision', 'terminal']", flowchart)
        self.assertIn("drag_empty_title: 'Flowchart node'", flowchart)
        self.assertIn("maxRadius: 14", flowchart)
        self.assertIn("const types = Array.isArray(rule.drag_empty_create)", editor)
        self.assertIn("this.showPalette(", editor)
        self.assertIn("rule.drag_empty_title ?? 'Add'", editor)

    def test_item_double_click_keeps_item_context_for_edit(self):
        editor = source("ssvg/editor.js")
        self.assertIn("Do not rebuild SVG between click #1 and click #2", editor)
        self.assertIn("this.refreshSelectionVisual()", editor)
        self.assertIn("event.preventDefault();", editor)
        self.assertIn("this.editSelected();", editor)
        self.assertIn("if (Math.hypot(dx, dy) < 4) return;", editor)

    def test_ssvg_export_builds_dual_zip_package(self):
        exporter = source("ssvg/core/export.js")
        zip_store = source("ssvg/core/zip_store.js")
        editor = source("ssvg/editor.js")
        self.assertIn("ssvg.json", exporter)
        self.assertIn("dualId = 'main'", exporter)
        self.assertIn("default_dual_ref: dualId", exporter)
        self.assertIn("${dualId}.svg", exporter)
        self.assertIn("${dualId}.json", exporter)
        self.assertIn("createStoreZip", exporter)
        self.assertIn("0x04034b50", zip_store)
        self.assertIn("button('Export'", editor)
        self.assertIn("downloadSsvgPackage", editor)
    def test_links_render_above_items(self):
        editor = source("ssvg/editor.js")
        items_pos = editor.index("for (const item of this.document.items.filter(item => containers.has(item.item_type)))")
        links_pos = editor.index("// Links are the top render layer")
        self.assertLess(items_pos, links_pos)

    def test_first_five_projection_modules_exist(self):
        index = source("ssvg/projections/index.js")
        for projection in ("mindmap", "matrix", "relational_schema", "flowchart", "timeline"):
            self.assertTrue((STATIC / "ssvg" / "projections" / f"{projection}.js").exists(), projection)
        for export_name in (
            "MindmapProjection",
            "MatrixProjection",
            "RelationalSchemaProjection",
            "FlowchartProjection",
            "TimelineProjection",
        ):
            self.assertIn(export_name, index)

    def test_matrix_has_first_class_row_and_column_operations(self):
        matrix = source("ssvg/projections/matrix.js")
        editor = source("ssvg/editor.js")
        self.assertIn("add_row:", matrix)
        self.assertIn("add_col:", matrix)
        self.assertIn("row_type: 'row'", matrix)
        self.assertIn("cell_type: 'cell'", matrix)
        self.assertIn("this.executeItemOperation(item, operationId)", editor)
        self.assertIn("if (operationId === 'add_row')", editor)
        self.assertIn("if (operationId === 'add_col')", editor)

    def test_item_type_captions_are_not_rendered(self):
        editor = source("ssvg/editor.js")
        css = source("ssvg/editor.css")
        self.assertNotIn("class: 'ssvg-type'", editor)
        self.assertNotIn(".ssvg-type{", css)

    def test_tabular_structures_do_not_use_generic_anchor_add(self):
        matrix = source("ssvg/projections/matrix.js")
        relations = source("ssvg/projections/relational_schema.js")
        timeline = source("ssvg/projections/timeline.js")
        self.assertNotIn("add: ['row']", matrix)
        self.assertNotIn("add: ['cell']", matrix)
        self.assertNotIn("add: ['field']", relations)
        self.assertIn("add: ['event', 'milestone']", timeline)

    def test_container_headers_and_operation_controls(self):
        editor = source("ssvg/editor.js")
        matrix = source("ssvg/projections/matrix.js")
        relations = source("ssvg/projections/relational_schema.js")
        timeline = source("ssvg/projections/timeline.js")
        self.assertIn("label_position: 'header'", matrix)
        self.assertIn("control: { position: 'bottom-right', label: '+R'", matrix)
        self.assertIn("control: { position: 'top-right', label: '+C'", matrix)
        self.assertIn("add_col:", relations)
        self.assertIn("class: 'ssvg-operation-control'", editor)
        self.assertIn("this.renderOperationControls(group, item)", editor)
        self.assertIn("add_control: { position: 'bottom-right'", timeline)
        self.assertIn("definition?.label_position === 'header'", editor)

    def test_relational_table_uses_add_col_operation(self):
        relations = source("ssvg/projections/relational_schema.js")
        self.assertIn("add_col:", relations)
        self.assertIn("cell_type: 'field'", relations)
        self.assertNotIn("bottom: { add: ['field']", relations)

    def test_relational_created_fields_use_same_geometry_defaults_as_seed_field(self):
        editor = source("ssvg/editor.js")
        relations = source("ssvg/projections/relational_schema.js")
        self.assertIn("const FIELD_DEFAULTS = Object.freeze({ w: 176, h: 34 })", relations)
        self.assertIn("defaults: FIELD_DEFAULTS", relations)
        self.assertIn("...(definition.defaults ?? {})", editor)
        self.assertIn("label: definition.defaults?.label ?? childType", editor)

    def test_projection_six_requires_registry_only(self):
        registry = source("ssvg/core/projection_registry.js")
        editor = source("ssvg/editor.js")
        self.assertIn("ProjectionRegistry.list()", editor)
        self.assertIn("ProjectionRegistry.get(type)", editor)
        self.assertNotIn("if (type === 'mindmap')", editor)
        self.assertNotIn("if (type === 'matrix')", editor)
        self.assertIn("function register(descriptor)", registry)

    def test_3d_surface_is_frozen_and_hidden(self):
        surface = source("surfaces/cw3d.js")
        self.assertIn("src = '/3d'", surface)
        self.assertIn("hidden: true", surface)
        legacy = source("bootstrap3d.js")
        self.assertIn("import './structure_render_batch.js';", legacy)


if __name__ == "__main__":
    unittest.main()
