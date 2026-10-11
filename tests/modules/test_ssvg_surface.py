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
        self.assertIn("unmountSurface", host)
        self.assertNotIn("if (surfaceId === 'ssvg')", host)
        self.assertNotIn("if (surfaceId === 'cw3d')", host)

    def test_ssvg_core_has_first_class_box_primitive(self):
        model = source("ssvg/core/model.js")
        self.assertIn("['frame', 'group', 'box', 'item', 'link']", model)
        for name in ("addFrame", "addGroup", "addBox", "addItem", "addLink"):
            self.assertIn(f"function {name}", model)
        self.assertIn("Containment has one source of truth: parent_ref", model)

    def test_box_collection_uses_correct_plural_name(self):
        model = source("ssvg/core/model.js")
        self.assertIn("kind === 'box' ? 'boxes'", model)
        self.assertIn("document[collectionName(kind)]", model)
        self.assertNotIn("document[`${kind}s`]", model)

    def test_box_stroke_has_enabled_and_color_per_side(self):
        model = source("ssvg/core/model.js")
        self.assertIn("enabled: value?.enabled === true", model)
        self.assertIn("['top', 'right', 'bottom', 'left']", model)

    def test_geometry_is_projection_state_not_structure(self):
        model = source("ssvg/core/model.js")
        layout = source("ssvg/core/box_layout.js")
        self.assertIn("Geometry MUST NOT be used to infer", model)
        self.assertIn("x/y/w/h are projection geometry", layout)

    def test_box_layout_is_measure_then_arrange(self):
        layout = source("ssvg/core/box_layout.js")
        self.assertIn("Phase 1: MEASURE bottom-up.", layout)
        self.assertIn("Phase 2: ARRANGE top-down.", layout)
        self.assertIn("function measureRecord", layout)
        self.assertIn("function arrangeRecord", layout)
        self.assertNotIn("for (let pass = 0; pass < 3", layout)

    def test_position_refs_use_colon_and_zero_based_axes(self):
        model = source("ssvg/core/model.js")
        self.assertIn("function rowRef(parentRef, rowIndex)", model)
        self.assertIn("function colRef(parentRef, colIndex)", model)
        self.assertIn("function cellRef(parentRef, rowIndex, colIndex)", model)
        self.assertIn(":r", model)
        self.assertIn(":c", model)

    def test_reindex_remaps_semantic_references(self):
        model = source("ssvg/core/model.js")
        self.assertIn("function remapReferences(document, refMap)", model)
        self.assertIn("link.source_ref = mapValue(link.source_ref)", model)
        self.assertIn("link.target_ref = mapValue(link.target_ref)", model)
        self.assertIn("function reindexMatrix(document, matrixRef)", model)

    def test_mindmap_and_flowchart_support_side_aware_auto_align(self):
        mindmap = source("ssvg/projections/mindmap.js")
        flowchart = source("ssvg/projections/flowchart.js")
        editor = source("ssvg/editor.js")
        layout = source("ssvg/core/auto_align_layout.js")
        self.assertIn("auto_align: { default: true, parent_source: 'parent_ref' }", mindmap)
        self.assertIn("auto_align: { default: true, parent_source: 'flow_link' }", flowchart)
        self.assertIn("output_anchor", layout)
        self.assertIn("groups = { left: [], right: [], top: [], bottom: [] }", layout)
        self.assertIn("drag.source_side", editor)
        self.assertIn("Auto align:", editor)

    def test_mindmap_anchor_add_preserves_output_anchor_side(self):
        editor = source("ssvg/editor.js")
        self.assertIn("createFromAddControl(parent, control, clientX, clientY, outputAnchor = 'right')", editor)
        self.assertIn("SemanticCommands.addHierarchyChild(this.document, grammar, parent, role, outputAnchor)", editor)
        self.assertIn("this.createFromAddControl(record, { add: types, title: 'Add' }, clientX, clientY, side)", editor)

    def test_mindmap_reparent_updates_projection_output_anchor_only(self):
        editor = source("ssvg/editor.js")
        self.assertIn("const moved = SemanticCommands.reparentHierarchyTarget(this.document, source, target)", editor)
        self.assertIn("moved.output_anchor = drag.target.side", editor)

    def test_auto_align_item_drag_uses_ctrl_for_projection_and_plain_drag_for_child(self):
        editor = source("ssvg/editor.js")
        drag = source("ssvg/core/auto_align_drag.js")
        self.assertIn("event.ctrlKey || event.metaKey", editor)
        self.assertIn("mode: 'projection'", editor)
        self.assertIn("mode: 'auto_align_child'", editor)
        self.assertIn("AutoAlignDrag.update", editor)
        self.assertIn("context.child.output_anchor = targetAnchor", drag)
        self.assertIn("item.order = order", drag)
        self.assertIn("this.drag.start_origin_x + point.x - this.drag.start_world_x", editor)

    def test_auto_align_graph_is_shared_by_mindmap_and_flowchart(self):
        graph = source("ssvg/core/auto_align_graph.js")
        layout = source("ssvg/core/auto_align_layout.js")
        drag = source("ssvg/core/auto_align_drag.js")
        self.assertIn("parent_source === 'parent_ref'", graph)
        self.assertIn("parent_source === 'flow_link'", graph)
        self.assertIn("AutoAlignGraph.parentMap", layout)
        self.assertIn("AutoAlignGraph.parentMap", drag)

    def test_output_anchor_is_projection_state_not_cw_semantics(self):
        model = source("ssvg/core/model.js")
        codec = source("ssvg/core/cw_svg_codec.js")
        self.assertIn("output_anchor:", model)
        self.assertIn("delete value.output_anchor", codec)
        self.assertIn("projection_state:", codec)
        self.assertIn("output_anchor: item.output_anchor", codec)

    def test_auto_align_off_snapshots_derived_geometry_for_free_edit(self):
        editor = source("ssvg/editor.js")
        self.assertIn("snapshotAutoAlignedGeometry", editor)
        self.assertIn("item.x = rect.x", editor)
        self.assertIn("item.y = rect.y", editor)
    def test_mindmap_is_parent_child_hierarchy_not_semantic_link(self):
        mindmap = source("ssvg/projections/mindmap.js")
        commands = source("ssvg/core/semantic_commands.js")
        editor = source("ssvg/editor.js")
        self.assertIn("semantic_model: 'label_text_parent_child_hierarchy'", mindmap)
        self.assertIn("SsvgModel.reparentItem(document, source.id, target.id)", commands)
        self.assertIn("renderHierarchyEdges", editor)
        self.assertIn("data-parent-ref", editor)
        self.assertIn("data-child-ref", editor)

    def test_mindmap_cycle_candidates_are_rejected_before_targeting(self):
        editor = source("ssvg/editor.js")
        self.assertIn("SsvgModel.descendants(this.document, source.id).includes(target.id)", editor)
        self.assertIn("this.isValidCandidate(source, record, sourceRule, targetRule)", editor)

    def test_cross_parent_links_use_locked_type_set(self):
        model = source("ssvg/core/model.js")
        editor = source("ssvg/editor.js")
        for relation in ("parent", "dependency", "relation", "reference"):
            self.assertIn(f"{relation}: Object.freeze", model)
        self.assertNotIn("bind: Object.freeze", model)
        self.assertIn("chooseCrossParentLinkType", editor)
        self.assertIn("'Link type'", editor)
        self.assertIn("createCrossParentLink", editor)

    def test_flowchart_keeps_explicit_semantic_links(self):
        flowchart = source("ssvg/projections/flowchart.js")
        editor = source("ssvg/editor.js")
        self.assertIn("link_type: 'flow'", flowchart)
        self.assertIn("SsvgModel.addLink(this.document", editor)

    def test_relation_candidates_are_filtered_by_structural_scope(self):
        relations = source("ssvg/projections/relational_schema.js")
        editor = source("ssvg/editor.js")
        self.assertIn("disallow_same_ancestor_role: 'table'", relations)
        self.assertIn("source.parent_ref === target.parent_ref", editor)
        self.assertIn("ancestorByRole", editor)

    def test_matrix_has_explicit_rows_columns_cells_and_operations(self):
        matrix = source("ssvg/projections/matrix.js")
        commands = source("ssvg/core/semantic_commands.js")
        self.assertIn("role: 'matrix'", matrix)
        self.assertIn("role: 'column'", commands)
        self.assertIn("role: 'row'", commands)
        self.assertIn("role: 'cell'", commands)
        self.assertIn("add_row:", matrix)
        self.assertIn("add_col:", matrix)
        self.assertIn("SsvgModel.reindexMatrix", commands)

    def test_relations_use_table_row_cell_and_column_boxes(self):
        relations = source("ssvg/projections/relational_schema.js")
        commands = source("ssvg/core/semantic_commands.js")
        model = source("ssvg/core/model.js")
        self.assertIn("role: 'table'", relations)
        self.assertIn("role: 'column'", relations)
        self.assertIn("role: 'row'", commands)
        self.assertIn("role: 'field'", commands)
        self.assertIn("add_col:", relations)
        self.assertIn("reindexSingleColumnTable", model)
        self.assertIn("column.member_refs", relations)

    def test_box_stroke_commands_can_target_reference_boxes(self):
        commands = source("ssvg/core/semantic_commands.js")
        self.assertIn("function setBoxStroke(document, boxRef, side, value)", commands)
        self.assertIn("function setBoxStrokeAll(document, boxRef, value)", commands)
        self.assertIn("found.record.stroke[side]", commands)

    def test_timeline_root_adds_lines_not_events(self):
        timeline = source("ssvg/projections/timeline.js")
        commands = source("ssvg/core/semantic_commands.js")
        self.assertIn("add_lane:", timeline)
        self.assertIn("title: 'Add timeline line'", timeline)
        self.assertIn("role: 'lane'", commands)
        self.assertIn("nextLineNumber", commands)
        self.assertIn("add: ['event', 'milestone']", timeline)

    def test_selected_flowchart_nodes_keep_their_semantic_shape(self):
        editor = source("ssvg/editor.js")
        self.assertIn("group.append(itemShape('ssvg-selection-outline'))", editor)
        self.assertIn("record.item_type === 'decision'", editor)
        self.assertIn("record.item_type === 'terminal'", editor)

    def test_selection_outline_never_inherits_item_fill(self):
        css = source("ssvg/editor.css")
        self.assertIn(".ssvg-item>.ssvg-selection-outline,.ssvg-box>.ssvg-selection-outline{fill:none", css)

    def test_parent_labels_render_outside_upper_left_in_caps(self):
        editor = source("ssvg/editor.js")
        css = source("ssvg/editor.css")
        self.assertIn("labelPosition === 'outside'", editor)
        self.assertIn("String(record.label).toUpperCase()", editor)
        self.assertIn("-rect.w / 2", editor)
        self.assertIn("-rect.h / 2 - 4", editor)
        self.assertIn(".ssvg-box-label-outside", css)

    def test_box_strokes_render_per_side(self):
        editor = source("ssvg/editor.js")
        self.assertIn("stroke?.enabled !== true", editor)
        self.assertIn("stroke: stroke.color", editor)
        self.assertIn("ssvg-box-stroke-", editor)

    def test_export_strips_editor_chrome(self):
        exporter = source("ssvg/core/export.js")
        self.assertIn(".ssvg-operation-control", exporter)
        self.assertIn(".ssvg-selection-outline", exporter)
        self.assertIn("contentBoundsForRefs", exporter)
        self.assertIn("serializeParentSvg", exporter)
        self.assertIn("ssvg.json", exporter)

    def test_explicit_links_render_above_semantic_elements(self):
        editor = source("ssvg/editor.js")
        self.assertIn("// Explicit semantic LINKs are the top render layer.", editor)
        self.assertLess(
            editor.index("for (const item of this.document.items.filter"),
            editor.index("// Explicit semantic LINKs are the top render layer."),
        )

    def test_projection_registry_accepts_box_only_grammars(self):
        registry = source("ssvg/core/projection_registry.js")
        self.assertIn("const hasBoxes = descriptor.box_types", registry)
        self.assertIn("if (!hasItems && !hasBoxes)", registry)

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

    def test_3d_surface_is_frozen_and_hidden(self):
        surface = source("surfaces/cw3d.js")
        self.assertIn("src = '/3d'", surface)
        self.assertIn("hidden: true", surface)
        legacy = source("bootstrap3d.js")
        self.assertIn("import './structure_render_batch.js';", legacy)


if __name__ == "__main__":
    unittest.main()
