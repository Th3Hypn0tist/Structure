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
        mindmap = source("ssvg/projections/mindmap/projection.js")
        flowchart = source("ssvg/projections/flowchart/projection.js")
        editor = source("ssvg/editor.js")
        layout = source("ssvg/core/auto_align_layout.js")
        self.assertIn("topology_link_type: 'parent'", mindmap)
        self.assertIn("topology_link_type: 'flow'", flowchart)
        self.assertIn("auto_align: { default: true }", mindmap)
        self.assertIn("auto_align: { default: true }", flowchart)
        self.assertIn("normalizeOutputAnchor", layout)
        self.assertIn("siblingAxis", layout)
        self.assertIn("interpolateAlignedAxis", layout)
        self.assertIn("solveChildGroup", layout)
        self.assertIn("measureTree", layout)
        self.assertIn("placeGroupOutsideParent", layout)
        self.assertIn("drag.source_side", editor)
        self.assertIn("renderAutoAlignControl", editor)
        self.assertNotIn("Auto align:", editor)

    def test_auto_align_group_switch_requires_full_node_boundary_crossing(self):
        drag = source("ssvg/core/auto_align_drag.js")
        editor = source("ssvg/editor.js")
        self.assertIn("function sideForDraggedRect(", drag)
        self.assertIn("child.top > parent.bottom", drag)
        self.assertIn("child.bottom < parent.top", drag)
        self.assertIn("child.left > parent.right", drag)
        self.assertIn("child.right < parent.left", drag)
        self.assertIn("return normalizeOutputAnchor(currentSide)", drag)
        self.assertIn("offset: {", editor)
        self.assertIn("const draggedCenter = {", editor)

    def test_auto_align_owned_axis_is_transiently_free_during_drag(self):
        layout = source("ssvg/core/auto_align_layout.js")
        editor = source("ssvg/editor.js")
        self.assertIn("options.transientFreeRef", layout)
        self.assertIn("auto_align_enabled: false", layout)
        self.assertIn("children.some(child => child.id === transientFreeRef)", layout)
        self.assertIn("this.drag?.mode === 'auto_align_child'", editor)
        self.assertIn("{ transientFreeRef }", editor)
        finish = editor.split("  finishAutoAlignChildDrag() {", 1)[1].split("\n  beginReorderDrag(", 1)[0]
        self.assertIn("this.drag = null", finish)
        self.assertIn("if (started) this.render()", finish)

    def test_auto_align_item_drag_keeps_projection_origin_out_of_child_drag(self):
        editor = source("ssvg/editor.js")
        drag = source("ssvg/core/auto_align_drag.js")
        self.assertIn("mode: 'auto_align_child'", editor)
        self.assertIn("AutoAlignDrag.update", editor)
        self.assertIn("context.child.output_anchor = targetAnchor", drag)
        self.assertIn("item.order = order", drag)
        self.assertIn("renderProjectionLabel", editor)
        self.assertIn("mode: 'projection'", editor)

    def test_auto_align_graph_is_shared_by_mindmap_and_flowchart(self):
        graph = source("ssvg/core/auto_align_graph.js")
        layout = source("ssvg/core/auto_align_layout.js")
        drag = source("ssvg/core/auto_align_drag.js")
        self.assertIn("grammar?.graph?.topology_link_type", graph)
        self.assertNotIn("parent_source === 'parent_ref'", graph)
        self.assertNotIn("parent_source === 'flow_link'", graph)
        self.assertIn("AutoAlignGraph.parentMap", layout)
        self.assertIn("AutoAlignGraph.parentMap", drag)


    def test_floating_graph_links_persist_anchor_navigation_state(self):
        model = source("ssvg/core/model.js")
        graph = source("ssvg/core/floating_graph.js")
        commands = source("ssvg/editor/commands.js")
        self.assertIn("source_anchor:", model)
        self.assertIn("target_anchor:", model)
        self.assertIn("directionalNeighbors", graph)
        self.assertIn("ArrowLeft", commands)
        self.assertIn("ArrowRight", commands)
        self.assertIn("ArrowUp", commands)
        self.assertIn("ArrowDown", commands)
        self.assertIn("Geometry/proximity is deliberately not consulted", graph)


    def test_floating_graph_link_endpoint_drag_rewires_existing_link(self):
        editor = source("ssvg/editor.js")
        targeting = source("ssvg/editor/targeting.js")
        commands = source("ssvg/core/semantic_commands.js")
        css = source("ssvg/editor.css")
        self.assertIn("beginLinkEndpointDrag", editor)
        self.assertIn("updateLinkEndpointDrag", editor)
        self.assertIn("finishLinkEndpointDrag", editor)
        self.assertIn("SemanticCommands.rewireGraphLink", editor)
        self.assertIn("SemanticCommands.canRewireGraphLink", targeting)
        self.assertIn("renderLinkEndpointPreview", editor)
        self.assertIn("ssvg-link-endpoint", editor)
        self.assertIn("function graphRewirePlan", commands)
        self.assertIn("excludeLinkRef", commands)
        self.assertIn(".ssvg-link-hit", css)
        self.assertIn(".ssvg-link-endpoint", css)

    def test_child_group_drag_is_projection_only_and_persisted(self):
        editor = source("ssvg/editor.js")
        drag = source("ssvg/core/auto_align_drag.js")
        graph = source("ssvg/core/auto_align_graph.js")
        codec = source("legacy/ssvg/cw_svg_codec.js")
        self.assertIn("beginChildGroupDrag", editor)
        self.assertIn("updateChildGroupDrag", editor)
        self.assertIn("finishChildGroupDrag", editor)
        self.assertIn("childGroupDragContext", drag)
        self.assertIn("updateChildGroup", drag)
        self.assertIn("setChildGroupPosition", graph)
        self.assertIn("child_group_positions:", codec)
        self.assertIn("root_ref:", codec)
        self.assertIn("link_projection_state", codec)
        self.assertIn("CanonicalLinkAdapter.rebuildDerivedLinks", codec)
        self.assertNotIn("origin: Array.isArray(projection.origin)", codec)

    def test_many_to_one_primary_links_do_not_fall_back_to_secondary_routing(self):
        editor = source("ssvg/editor.js")
        routing = editor.split("primaryLinkGroupsForProjection(projection, grammar)", 1)[1].split("openChildGroupSettings", 1)[0]
        sync = editor.split("syncFloatingGraphAnchors()", 1)[1].split("projectionBounds(", 1)[0]
        render = editor.split("renderLink(link, recordMap)", 1)[1].split("renderAnchor(", 1)[0]

        self.assertIn("AutoAlignGraph.topologyLinks(this.document, projection, grammar)", routing)
        self.assertNotIn("parentMap(", routing)
        self.assertIn("target.output_anchor", routing)
        self.assertNotIn("parentByChild.get(link.target_ref)", sync)
        self.assertIn("this.primaryLinkGroupsForProjection(", render)
        self.assertNotIn("this.childGroupsForProjection(", render.split("let bundle = null", 1)[1].split("const pathData", 1)[0])

    def test_primary_hierarchy_links_have_one_junction_routing_style(self):
        editor = source("ssvg/editor.js")
        group_block = editor.split("childGroupsForProjection(projection, grammar)", 1)[1].split("openChildGroupSettings", 1)[0]
        render_block = editor.split("renderLink(link, recordMap)", 1)[1].split("renderAnchor(", 1)[0]
        settings_block = editor.split("openChildGroupSettings(projection, groupState)", 1)[1].split("beginChildGroupDrag(", 1)[0]

        self.assertIn("const handleX = junctionX", group_block)
        self.assertIn("const handleY = junctionY", group_block)
        self.assertIn("const primaryPair = bundle ? fallbackPair : pair", render_block)
        self.assertIn("[bundle.junction_x, bundle.junction_y]", render_block)
        self.assertIn("primaryPair.source", render_block)
        self.assertIn("primaryPair.target", render_block)
        self.assertNotIn("id: 'connector_type'", settings_block)

    def test_child_group_double_click_opens_shared_layout_settings(self):
        editor = source("ssvg/editor.js")
        graph = source("ssvg/core/auto_align_graph.js")
        layout = source("ssvg/core/auto_align_layout.js")
        codec = source("legacy/ssvg/cw_svg_codec.js")
        menu = source("webgui/context_menu.js")
        self.assertIn("openChildGroupSettings", editor)
        self.assertIn("handle.addEventListener('dblclick'", editor)
        self.assertIn("this.openContextMenu({", editor)
        self.assertIn("webgui-context-menu", menu)
        self.assertIn("connector_type", graph)
        self.assertIn("connector_type", editor)
        self.assertIn("'curved'", graph)
        self.assertIn("'angular'", graph)
        self.assertIn("child_group_settings:", codec)
        self.assertIn("layout handle", editor.lower())
        self.assertNotIn("packChildGroup", layout)

    def test_floating_node_double_click_opens_data_editor(self):
        editor = source("ssvg/editor.js")
        menu = source("webgui/context_menu.js")
        self.assertIn("openNodeEditor(record)", editor)
        self.assertIn("Node data", editor)
        self.assertIn("this.openContextMenu({", editor)
        self.assertIn("class WebGuiContextMenuElement", menu)
        self.assertIn("min_inputs", editor)
        self.assertIn("max_inputs", editor)
        self.assertIn("min_outputs", editor)
        self.assertIn("max_outputs", editor)
        self.assertIn("behavior", editor)
        self.assertIn("label.addEventListener('click'", editor)
        self.assertIn("label.addEventListener('dblclick'", editor)

    def test_one_context_element_serves_editor_contexts(self):
        editor = source("ssvg/editor.js")
        menu = source("webgui/context_menu.js")
        css = source("ssvg/editor.css")
        self.assertIn("document.createElement('webgui-context-menu')", editor)
        self.assertIn("openContextMenu(context)", editor)
        self.assertIn("kind: 'choices'", editor)
        self.assertIn("kind: 'form'", editor)
        self.assertNotIn("document.createElement('dialog')", editor)
        self.assertNotIn("window.prompt(", editor)
        self.assertIn("No Structure/CW/Projection semantics belong here.", menu)
        self.assertNotIn(".ssvg-group-settings{", css)
        self.assertNotIn(".ssvg-palette{", css)

    def test_floating_graph_runtime_uses_same_topology_and_behaviors(self):
        runtime = source("ssvg/core/floating_graph_runtime.js")
        self.assertIn("SemanticCommands.graphLinkType", runtime)
        self.assertIn("waiting_join", runtime)
        self.assertIn("waiting_select", runtime)
        self.assertIn("waiting_delay", runtime)
        self.assertIn("behavior === 'terminal'", runtime)
        self.assertIn("via_link_ref", runtime)

    def test_output_anchor_is_projection_state_not_cw_semantics(self):
        model = source("ssvg/core/model.js")
        codec = source("legacy/ssvg/cw_svg_codec.js")
        adapter = source("ssvg/core/canonical_link_adapter.js")
        self.assertIn("output_anchor:", model)
        self.assertIn("editor_state:", codec)
        self.assertIn("projection_state:", codec)
        self.assertIn("canonical:", codec)
        self.assertIn("link_projection_state", codec)
        self.assertNotIn("output_anchor: link.", codec)
        self.assertNotIn("output_anchor", adapter.split("const property = {", 1)[1].split("owner.properties.push(property)", 1)[0])


    def test_auto_align_off_snapshots_only_the_toggled_node_geometry(self):
        editor = source("ssvg/editor.js")
        self.assertIn("toggleNodeAutoAlign(record)", editor)
        self.assertIn("record.auto_align_position = [", editor)
        self.assertIn("Number(rect.x) - Number(parentRect.x) - groupX", editor)
        self.assertIn("Number(rect.y) - Number(parentRect.y) - groupY", editor)
        self.assertIn("record.auto_align_enabled = enabling", editor)
        self.assertNotIn("snapshotAutoAlignedGeometry", editor)

    def test_mindmap_is_explicit_parent_link_floating_graph(self):
        mindmap = source("ssvg/projections/mindmap/projection.js")
        commands = source("ssvg/core/semantic_commands.js")
        editor = source("ssvg/editor.js")
        self.assertIn("topology_link_type: 'parent'", mindmap)
        self.assertIn("parent_ref: projection.group_ref", commands)
        self.assertIn("connectGraphNodes(", commands)
        self.assertNotIn("renderHierarchyEdges", editor)
        self.assertNotIn("semantic_model: 'label_text_parent_child_hierarchy'", mindmap)

    def test_mindmap_cycle_candidates_are_rejected_from_explicit_link_graph(self):
        commands = source("ssvg/core/semantic_commands.js")
        editor = source("ssvg/editor.js")
        self.assertIn("graphHasPath", commands)
        self.assertIn("grammar?.graph?.acyclic === true", commands)
        self.assertIn("SemanticCommands.canConnectGraphNodes", editor)

    def test_cross_parent_link_vocabulary_is_open_but_parent_stays_local(self):
        model = source("ssvg/core/model.js")
        editor = source("ssvg/editor.js")
        self.assertIn("canonical link_type_ref must be a non-empty string", model)
        self.assertIn("generic: true", model)
        self.assertIn("linkType === 'parent'", editor)
        self.assertIn("cannot cross Parent boundaries", editor)
        self.assertIn("chooseCrossParentLinkType", editor)
        self.assertIn("createCrossParentLink", editor)

    def test_cross_projection_links_have_explicit_render_identity(self):
        editor = source("ssvg/editor.js")
        css = source("ssvg/editor.css")
        self.assertIn("source.projection_ref !== target.projection_ref", editor)
        self.assertIn("ssvg-link-cross-projection", editor)
        self.assertIn("'data-source-projection-ref'", editor)
        self.assertIn("'data-target-projection-ref'", editor)
        self.assertIn("SsvgModel.linkType(link.link_type)", editor)
        self.assertIn(".ssvg-link-cross-projection>.ssvg-link", css)

    def test_flowchart_keeps_explicit_semantic_links(self):
        flowchart = source("ssvg/projections/flowchart/projection.js")
        editor = source("ssvg/editor.js")
        self.assertIn("topology_link_type: 'flow'", flowchart)
        self.assertIn("SemanticCommands.connectGraphNodes", editor)


    def test_schema_reorder_handles_belong_to_rows_not_reference_column(self):
        schema = source("ssvg/projections/schema.js")
        editor = source("ssvg/editor.js")
        controls = source("ssvg/editor/controls.js")
        css = source("ssvg/editor.css")
        self.assertIn("movement: 'reorder_only'", schema)
        self.assertIn("reference: true", schema)
        self.assertIn("record.layout?.reference === true", editor)
        self.assertIn("ssvg-reorder-handle-hit", controls)
        self.assertIn("ssvg-reorder-handle-bg", controls)
        self.assertIn(".ssvg-reorder-handle-hit", css)
        self.assertIn(".ssvg-reorder-handle-bg", css)

    def test_schema_relation_candidates_are_filtered_by_structural_scope(self):
        schema = source("ssvg/projections/schema.js")
        editor = source("ssvg/editor.js")
        model = source("ssvg/core/model.js")
        self.assertIn("disallow_same_ancestor_role: 'table'", schema)
        self.assertIn("bindable: true", schema)
        self.assertIn("bind_sides: ['left', 'right']", schema)
        self.assertIn("target_role: 'field'", schema)
        self.assertIn("target_kinds: ['schema_property', 'state_value']", schema)
        self.assertIn("data-target-kind': 'schema_property'", editor)
        self.assertIn("data-target-kind': 'state_value'", editor)
        self.assertIn("SemanticCommands.setSchemaPropertyType", editor)
        self.assertIn("SemanticCommands.schemaRuntimeValue", editor)
        self.assertIn("runtime_values: {}", model)
        runtime_state = source("ssvg/core/runtime_state.js")
        self.assertIn("JSON.stringify([entityRef, propertyRef])", runtime_state)
        self.assertIn("function migrate(document, entityRef, oldPropertyRef, newPropertyRef)", runtime_state)
        self.assertIn("sourceRule?.target_role", editor)
        self.assertIn("source.parent_ref === target.parent_ref", editor)
        self.assertIn("ancestorByRole", editor)
        self.assertIn("schemaSemanticTargetCandidates", editor)
        self.assertIn("target_kind: targetKind", editor)
        self.assertIn("mode === 'state_value_bind'", editor)
        self.assertIn("sourceRule?.required_target_kind", editor)
        self.assertIn("accept_link_types: ['relation']", schema)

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

    def test_schema_uses_one_table_definition_with_field_rows(self):
        schema = source("ssvg/projections/schema.js")
        commands = source("ssvg/core/semantic_commands.js")
        model = source("ssvg/core/model.js")
        registry = source("ssvg/projections/index.js")
        self.assertIn("id: 'schema'", schema)
        self.assertIn("label: 'Schema'", schema)
        self.assertIn("role: 'table'", schema)
        self.assertIn("role: 'column'", schema)
        self.assertIn("role: 'row'", commands)
        self.assertIn("role: 'field'", commands)
        self.assertIn("add_field:", schema)
        self.assertIn("reindexSingleColumnTable", model)
        self.assertIn("column.member_refs", schema)
        self.assertNotIn("registerAlias", registry)
        self.assertNotIn("relational_schema", registry)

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


    def test_flowchart_reference_style_does_not_own_connector_geometry(self):
        editor = source("ssvg/editor.js")
        flow_editor = source("ssvg/projections/flowchart/editor.js")
        css = source("ssvg/editor.css")
        graph = source("ssvg/core/auto_align_graph.js")
        self.assertIn("orthogonalLinkPath", editor)
        self.assertIn("connector_type", editor)
        self.assertIn("ssvg-link-angular", editor)
        self.assertIn("CONNECTOR_TYPES", graph)
        self.assertIn("'curved'", graph)
        self.assertIn("'angular'", graph)
        self.assertIn("marker-end", editor)
        self.assertIn("ssvg-flow-arrow", editor)
        self.assertIn("ssvg-link-flowchart", flow_editor)
        self.assertIn('.ssvg-item[data-projection-type="flowchart"]', css)
        self.assertIn(".ssvg-link-flowchart>.ssvg-link", css)
        self.assertIn(".ssvg-flow-arrowhead", css)
        self.assertIn("Connector geometry remains", css)

    def test_flowchart_input_output_use_normal_floating_graph_flow_profiles(self):
        flowchart = source("ssvg/projections/flowchart/nodes/flow.js")
        input_block = flowchart.split("input: profile('input',", 1)[1].split("output: profile('output',", 1)[0]
        output_block = flowchart.split("output: profile('output',", 1)[1].split("subprocess: profile('subprocess',", 1)[0]

        for block in (input_block, output_block):
            self.assertIn("min_inputs: 1", block)
            self.assertIn("max_inputs: 1", block)
            self.assertIn("min_outputs: 1", block)
            self.assertIn("max_outputs: 1", block)

        self.assertIn("data: { behavior: 'input'", input_block)
        self.assertIn("data: { behavior: 'output'", output_block)
        self.assertNotIn("boundary_socket", input_block)
        self.assertNotIn("boundary_socket", output_block)

    def test_selected_flowchart_nodes_keep_their_semantic_shape_and_label_z_order(self):
        editor = source("ssvg/editor.js")
        outline = "group.append(itemShape('ssvg-selection-outline'))"
        label = "const label = svg('text',"
        self.assertIn(outline, editor)
        self.assertLess(editor.index(outline), editor.index(label, editor.index("renderItem(record)")))
        self.assertIn("record.item_type === 'decision'", editor)
        self.assertIn("['start', 'end', 'terminal'].includes(record.item_type)", editor)


    def test_state_source_detail_and_button_runtime_use_current_state_source_behavior(self):
        flow_editor = source("ssvg/projections/flowchart/editor.js")
        flow_runtime = source("ssvg/projections/flowchart/runtime.js")
        runtime = source("ssvg/core/floating_graph_runtime.js")
        self.assertIn("=== 'state_source'", flow_editor)
        self.assertIn("button emitted", flow_runtime)
        self.assertIn("function coerceStateSourceValue", runtime)
        self.assertIn("source.value_type", runtime)

    def test_browser_diagnostics_buttons_stack_in_bottom_right(self):
        editor = source("ssvg/editor.js")
        css = source("ssvg/editor.css")
        self.assertIn("Browser tests", editor)
        self.assertIn("Errors (0)", editor)
        self.assertIn("this.diagnosticDock.append(this.browserTestsButton, this.errorButton)", editor)
        self.assertIn(".ssvg-diagnostic-dock", css)
        self.assertIn("right:12px", css)
        self.assertIn("bottom:12px", css)
        self.assertIn("flex-direction:column", css)

    def test_projection_registry_supports_optional_capabilities(self):
        registry = source("ssvg/core/projection_registry.js")
        projections = source("ssvg/projections/index.js")
        self.assertIn("function registerPlugin(plugin)", registry)
        self.assertIn("function capability(id, name)", registry)
        self.assertIn("ProjectionRegistry.registerPlugin(FlowchartPlugin)", projections)

    def test_mindmap_nodes_are_a_separate_graph_node_group(self):
        projection = source("ssvg/projections/mindmap/projection.js")
        graph_nodes = source("ssvg/projections/mindmap/nodes/graph.js")
        registry = source("ssvg/projections/index.js")
        self.assertIn("NodeGroups.compose(GraphNodeGroup)", projection)
        self.assertIn("node_groups: nodes.groups", projection)
        self.assertIn("id: 'graph'", graph_nodes)
        self.assertIn("node_group_ref: 'graph'", graph_nodes)
        self.assertIn("node_class: 'graph'", graph_nodes)
        self.assertIn("from './mindmap/index.js'", registry)

    def test_empty_canvas_uses_the_same_cascading_add_menu(self):
        add_menu = source("ssvg/editor/add_menu.js")
        interaction = source("ssvg/editor/interaction.js")
        editor = source("ssvg/editor.js")
        flowchart = source("ssvg/projections/flowchart/projection.js")
        mindmap = source("ssvg/projections/mindmap/projection.js")
        self.assertIn("'Add new'", add_menu)
        self.assertIn("rootEntries()", add_menu)
        self.assertIn("editor.addMenu.openCanvas", interaction)
        self.assertIn("{ seedType = null }", editor)
        self.assertIn("options.item_type ?? 'start'", flowchart)
        self.assertIn("add_menu: false", mindmap)

    def test_active_flowchart_node_groups_have_no_parallel_creation_lists(self):
        general = source("ssvg/projections/flowchart/nodes/general.js")
        flow = source("ssvg/projections/flowchart/nodes/flow.js")
        self.assertNotIn("drag_empty_create", general)
        self.assertNotIn("drag_empty_title", general)
        self.assertNotIn("drag_empty_create", flow)
        self.assertNotIn("drag_empty_title", flow)
        self.assertIn("creation:", general)
        self.assertIn("creation:", flow)

    def test_graph_add_control_uses_the_same_cascading_add_menu(self):
        editor = source("ssvg/editor.js")
        self.assertIn("return this.addMenu.openForSource(parent", editor)
        self.assertIn("grammar.node_groups", editor)
        self.assertNotIn("SemanticCommands.addGraphChild(", editor.split("createFromAddControl", 1)[1].split("addFromAnchor", 1)[0])

    def test_single_path_add_choices_auto_advance_at_every_level(self):
        add_menu = source("ssvg/editor/add_menu.js")
        self.assertIn("function collapseUnaryChoice(choice)", add_menu)
        self.assertIn("function resolveDecision(title, choices)", add_menu)
        self.assertIn("while (nextChoices.length === 1)", add_menu)
        self.assertIn("return { leaf: only, title: nextTitle, choices: [] }", add_menu)
        self.assertIn("return this.openDecision(", add_menu)
        self.assertIn("choice => this.commitCanvasChoice(choice, origin)", add_menu)
        self.assertIn("choice => this.commitSourceChoice(source, choice, context)", add_menu)

    def test_add_menu_has_one_root_title_and_uses_generic_single_path_resolution(self):
        menu = source("webgui/context_menu.js")
        add_menu = source("ssvg/editor/add_menu.js")
        self.assertIn("let columnTitle = ''", menu)
        self.assertNotIn("if (types.length === 1)", add_menu)
        self.assertNotIn("if (group.candidates.length === 1)", add_menu)
        self.assertIn("collapseUnaryChoice", add_menu)
        self.assertIn("resolveDecision", add_menu)
        self.assertIn("return [...nodeEntries, ...projectionEntries]", add_menu)

    def test_context_menu_renders_cascading_choices_as_side_by_side_columns(self):
        menu = source("webgui/context_menu.js")
        add_menu = source("ssvg/editor/add_menu.js")
        self.assertIn("choice-columns", menu)
        self.assertIn("choice-column", menu)
        self.assertIn("choice.has-children::after", menu)
        self.assertIn("choice.children", menu)
        self.assertIn("this.choicePath[level] = choice", menu)
        self.assertIn("childTitle: 'Bind point'", add_menu)
        self.assertIn("children: group.candidates.map(candidateChoice)", add_menu)


    def test_anchor_drag_uses_the_same_cascading_add_menu(self):
        editor = source("ssvg/editor.js")
        add_menu = source("ssvg/editor/add_menu.js")
        menu = source("webgui/context_menu.js")
        self.assertIn("new EditorAddMenu(this)", editor)
        self.assertIn("this.addMenu.openForSource(source", editor)
        self.assertNotIn("rule?.drag_empty_create", editor)
        self.assertIn("NodeCreation.groupedCandidates(", add_menu)
        self.assertIn("this.editor.document", add_menu)
        self.assertIn("childTitle: 'Bind point'", add_menu)
        self.assertIn("createNodeCandidateFromAnchor", add_menu)
        self.assertIn("choice.children", menu)


    def test_node_creation_candidates_use_live_document_capacity(self):
        resolver = source("ssvg/core/node_creation.js")
        add_menu = source("ssvg/editor/add_menu.js")
        self.assertIn("incidentCount(document, source, relation, 'outgoing')", resolver)
        self.assertIn("availableBindPoints(", resolver)
        self.assertIn("CanonicalLinkAdapter.canonicalLink", resolver)
        self.assertIn("point.max_bindings ?? 1", resolver)
        self.assertIn("NodeCreation.groupedCandidates(", add_menu)
        self.assertIn("this.editor.document", add_menu)


    def test_node_creation_candidates_are_generic_and_group_driven(self):
        resolver = source("ssvg/core/node_creation.js")
        general = source("ssvg/projections/flowchart/nodes/general.js")
        flow = source("ssvg/projections/flowchart/nodes/flow.js")
        state = source("ssvg/projections/flowchart/nodes/state.js")
        projection = source("ssvg/projections/flowchart/projection.js")
        self.assertIn("function candidates(document, grammar, source)", resolver)
        self.assertIn("function groupedCandidates(document, grammar, source)", resolver)
        self.assertIn(
            "routeAllows(document, grammar, source, sourceDef, targetType, targetDef, route)",
            resolver,
        )
        self.assertIn("NodeFlowCompatibility.accepts(", resolver)
        self.assertIn("route.relation", resolver)
        self.assertIn("target_group: 'general'", general)
        self.assertIn("target_group: 'general'", flow)
        self.assertIn("target_group: 'flow'", flow)
        self.assertIn("target_group: 'state'", flow)
        self.assertIn("requires_source_bind_points: true", flow)
        self.assertIn("target_group: 'flow'", state)
        self.assertIn("requires_target_bind_points: true", state)
        self.assertIn("GeneralNodeGroup", projection)

    def test_general_is_its_own_node_group_and_flow_state_bind_points_are_explicit(self):
        general = source("ssvg/projections/flowchart/nodes/general.js")
        flow = source("ssvg/projections/flowchart/nodes/flow.js")
        catalog = source("ssvg/projections/flowchart/nodes/catalog.js")
        self.assertIn("id: 'general'", general)
        self.assertIn("node_group_ref: 'general'", general)
        self.assertIn("link_type: 'parent'", general)
        self.assertIn("GENERAL_NODE_TYPES", catalog)
        self.assertNotIn("general: profile('general')", flow)
        self.assertIn("id: 'condition'", flow)
        self.assertIn("id: 'duration'", flow)
        self.assertIn("creatable: false", flow)


    def test_flowchart_nodes_are_split_into_general_flow_and_state_groups(self):
        projection = source("ssvg/projections/flowchart/projection.js")
        general_nodes = source("ssvg/projections/flowchart/nodes/general.js")
        flow_nodes = source("ssvg/projections/flowchart/nodes/flow.js")
        state_nodes = source("ssvg/projections/flowchart/nodes/state.js")
        catalog = source("ssvg/projections/flowchart/nodes/catalog.js")
        groups = source("ssvg/core/node_groups.js")
        self.assertIn("NodeGroups.compose", projection)
        self.assertIn("GeneralNodeGroup", projection)
        self.assertIn("FlowNodeGroup", projection)
        self.assertIn("StateNodeGroup", projection)
        self.assertIn("id: 'general'", general_nodes)
        self.assertIn("id: 'flow'", flow_nodes)
        self.assertIn("id: 'state'", state_nodes)
        self.assertIn("node_group_ref: 'general'", general_nodes)
        self.assertIn("node_group_ref: 'flow'", flow_nodes)
        self.assertIn("node_group_ref: 'state'", state_nodes)
        self.assertIn("general:", general_nodes)
        for node_type in ("process", "decision", "fork", "merge", "join", "start", "end", "delay", "input", "output", "subprocess"):
            self.assertIn(f"{node_type}:", flow_nodes)
        for node_type in ("button", "constant", "toggle", "slider"):
            self.assertIn(f"{node_type}:", state_nodes)
        self.assertIn("FLOWCHART_NODE_TYPES", catalog)
        self.assertIn("duplicate node group", groups)
        self.assertIn("belongs to both", groups)

    def test_decision_dynamic_ports_follow_explicit_output_anchor(self):
        ports = source("ssvg/core/floating_ports.js")
        self.assertIn("function outputAnchorAngle(record)", ports)
        self.assertIn("record?.output_anchor", ports)
        self.assertIn("return outputAnchorAngle(record)", ports)
        self.assertNotIn("target.x - recordRect.x", ports)
        self.assertNotIn("recordRect.x - source.x", ports)

    def test_shift_is_record_multiselect_and_frame_parent_pick_requires_ctrl_shift(self):
        editor = source("ssvg/editor.js")
        interaction = source("ssvg/editor/interaction.js")
        self.assertIn("Shift = multiselect", editor)
        self.assertIn("event.ctrlKey && event.shiftKey && this.activeViewRef === 'all'", editor)
        self.assertIn("this.selection.toggleRecord(record.id)", editor)
        self.assertIn("editor.selection.hasRecord(editor.drag.ref)", interaction)

    def test_flowchart_dynamic_port_settings_are_projection_local(self):
        editor = source("ssvg/editor.js")
        flow_editor = source("ssvg/projections/flowchart/editor.js")
        self.assertIn("nodePortSettings(editor, record)", flow_editor)
        self.assertIn("setNodePortSettings(editor, record, values)", flow_editor)
        self.assertIn("projectionEditor?.nodePortSettings?.(this, record)", editor)
        self.assertIn("projectionEditor?.setNodePortSettings?.(this, record, values)", editor)
        self.assertNotIn("FloatingPorts.", editor)

    def test_flowchart_presentation_is_projection_local(self):
        editor = source("ssvg/editor.js")
        flow_editor = source("ssvg/projections/flowchart/editor.js")
        self.assertIn("itemPresentation(editor, record, rect)", flow_editor)
        self.assertIn("linkPresentation(editor", flow_editor)
        self.assertIn("activateRecord(editor, record)", flow_editor)
        self.assertIn("FlowReadiness.evaluateNode", flow_editor)
        self.assertIn("FloatingPorts.model", flow_editor)
        self.assertIn("FloatingPorts.linkEndpointPair", flow_editor)
        self.assertNotIn("FlowReadiness.evaluateNode", editor)
        self.assertNotIn("FloatingPorts.model", editor)
        self.assertNotIn("ProjectionRegistry.get('flowchart')", editor)
        self.assertNotIn("?.type === 'flowchart'", editor)

    def test_flowchart_editor_and_runtime_are_projection_local_capabilities(self):
        editor = source("ssvg/editor.js")
        plugin = source("ssvg/projections/flowchart/index.js")
        flow_editor = source("ssvg/projections/flowchart/editor.js")
        runtime = source("ssvg/projections/flowchart/runtime.js")
        self.assertIn("editor: FlowchartEditor", plugin)
        self.assertIn("runtime: FlowchartRuntime", plugin)
        self.assertIn("ProjectionRegistry.capability(projection.type, 'runtime')", editor)
        self.assertIn("ProjectionRegistry.capability(projection.type, 'editor')", editor)
        self.assertIn("openLink(editor, link, recordMap)", flow_editor)
        self.assertIn("runSource(editor, record)", runtime)
        self.assertNotIn("FloatingGraphRuntime.arrive(", editor)


    def test_flowchart_projection_is_colocated_as_projection_plugin(self):
        projection = source("ssvg/projections/flowchart/projection.js")
        plugin_index = source("ssvg/projections/flowchart/index.js")
        registry = source("ssvg/projections/index.js")
        self.assertIn("export const FlowchartProjection", projection)
        self.assertIn("from './projection.js'", plugin_index)
        self.assertIn("from './flowchart/index.js'", registry)

    def test_render_orchestration_is_shared_and_atomic(self):
        editor = source("ssvg/editor.js")
        renderer = source("ssvg/editor/render.js")
        self.assertIn("new EditorRenderer(this)", editor)
        self.assertIn("return this.renderer.render()", editor)
        self.assertIn("document.createDocumentFragment()", renderer)
        self.assertIn("editor.world.replaceChildren(fragment)", renderer)
        self.assertIn("editor.renderBox(box)", renderer)
        self.assertIn("editor.renderItem(item)", renderer)
        self.assertIn("editor.renderLink(link, recordMap)", renderer)
        self.assertIn("editor.renderAnchorPreview(recordMap)", renderer)
        self.assertNotIn("this.world.replaceChildren()", editor)

    def test_layout_handle_drag_has_one_child_group_position_authority(self):
        editor = source("ssvg/editor.js")
        position = source("ssvg/editor/position.js")
        drag = source("ssvg/core/auto_align_drag.js")
        self.assertIn("this.position.beginChildGroupDrag(projection, groupState)", editor)
        self.assertIn("this.position.updateChildGroupDrag(drag, move)", editor)
        self.assertIn("Layout-handle movement has one authority: child_group_position", position)
        self.assertIn("AutoAlignDrag.updateChildGroup", editor)
        self.assertIn("setChildGroupPosition", drag)
        self.assertNotIn("projectionAutoAlignEnabled", position)
        self.assertNotIn("record.x = start.x + move.delta.x", position)

    def test_shared_auto_align_uses_declared_topology_link_types(self):
        graph = source("ssvg/core/auto_align_graph.js")
        editor = source("ssvg/editor.js")
        general = source("ssvg/projections/flowchart/nodes/general.js")
        flow = source("ssvg/projections/flowchart/nodes/flow.js")
        state = source("ssvg/projections/flowchart/nodes/state.js")
        self.assertIn("function topologyLinkTypes(grammar, projection = null)", graph)
        self.assertIn("route?.layout_topology === true", graph)
        self.assertIn("AutoAlignGraph.topologyLinks(", editor)
        self.assertIn("layout_topology: true", general)
        self.assertGreaterEqual(flow.count("layout_topology: true"), 2)
        self.assertIn("layout_topology: false", flow)
        self.assertIn("layout_topology: false", state)

    def test_disconnected_roots_keep_authored_positions_and_group_handles_ignore_auto_align_toggle(self):
        layout = source("ssvg/core/auto_align_layout.js")
        editor = source("ssvg/editor.js")
        self.assertIn("item.id === projection?.root_ref", layout)
        self.assertIn("Number(item.x ?? 0)", layout)
        self.assertIn("Number(item.y ?? 0)", layout)
        self.assertNotIn("previousRight + rootGap", layout)
        child_group_block = editor.split("childGroupsForProjection(projection, grammar)", 1)[1].split("openChildGroupSettings", 1)[0]
        self.assertIn("if (!grammar?.graph) return []", child_group_block)
        self.assertNotIn("projectionAutoAlignEnabled", child_group_block)

    def test_position_policy_owns_drag_while_auto_align_is_node_local(self):
        editor = source("ssvg/editor.js")
        interaction = source("ssvg/editor/interaction.js")
        position = source("ssvg/editor/position.js")
        self.assertIn("new EditorPosition(this)", editor)
        self.assertIn("toggleNodeAutoAlign(record)", editor)
        self.assertIn("record.auto_align_enabled = enabling", editor)
        self.assertIn("this.position.masterDragMode(record, projection, grammar)", editor)
        self.assertIn("this.position.beginProjectionDrag(projection)", editor)
        self.assertIn("editor.position.updateProjectionDrag(editor.drag, move)", interaction)
        self.assertIn("editor.position.updateItemDrag(editor.drag, move)", interaction)
        self.assertNotIn("toggleAutoAlign()", editor)
        self.assertNotIn("syncOriginsFromManualGeometry()", position)
        self.assertNotIn("projectionAutoAlignEnabled", position)
        self.assertNotIn("SsvgModel.moveItem", interaction)

    def test_auto_align_child_drag_keeps_pointer_capture_and_root_free_drag(self):
        editor = source("ssvg/editor.js")
        block = editor.split("kind: 'auto_align_child'", 1)[1].split("if (record.kind === 'box')", 1)[0]
        self.assertIn("captureTarget: this.canvas", block)
        self.assertIn("if (context)", editor)
        self.assertIn("A disconnected/root ITEM remains a normal free-drag item", editor)
        self.assertNotIn("if (!context) return", block)

    def test_floating_graph_side_authority_has_no_anchor_fallbacks(self):
        graph = source("ssvg/core/auto_align_graph.js")
        editor = source("ssvg/editor.js")
        model = source("ssvg/core/model.js")
        self.assertIn("throw new Error(`invalid output_anchor:", graph)
        self.assertNotIn("SIDES.includes(value) ? value : 'right'", graph)
        self.assertNotIn("values.layout_side", model)
        sync = editor.split("syncFloatingGraphAnchors()", 1)[1].split("projectionBounds(", 1)[0]
        self.assertIn("target.output_anchor", sync)
        self.assertNotIn("closestAnchorPair", sync)
        self.assertNotIn("Legacy package compatibility", sync)
        self.assertNotIn("target.output_anchor ?? link.source_anchor", editor)
        self.assertIn("junction_x:", editor)
        self.assertIn("junction_y:", editor)
        self.assertIn("this.bundledLinkPath(", editor)

    def test_all_pointer_gestures_share_one_finish_path(self):
        interaction = source("ssvg/editor/interaction.js")
        self.assertIn("finishPointerGesture()", interaction)
        self.assertIn("if (editor.linkEndpointDrag) editor.finishLinkEndpointDrag()", interaction)
        self.assertIn("if (editor.anchorDrag) editor.finishAnchorDrag()", interaction)
        self.assertIn("if (editor.childGroupDrag) editor.finishChildGroupDrag()", interaction)
        self.assertIn("editor.finishAutoAlignChildDrag()", interaction)
        self.assertGreaterEqual(interaction.count("addEventListener('pointerup', finishPointerGesture)"), 2)
        self.assertGreaterEqual(interaction.count("addEventListener('pointercancel', finishPointerGesture)"), 2)


    def test_canvas_and_window_interaction_lifecycle_is_shared(self):
        editor = source("ssvg/editor.js")
        interaction = source("ssvg/editor/interaction.js")
        position = source("ssvg/editor/position.js")
        self.assertIn("new EditorInteraction(this)", editor)
        self.assertIn("return this.interaction.bind()", editor)
        self.assertIn("canvas.addEventListener('pointermove'", interaction)
        self.assertIn("canvas.addEventListener('pointerdown'", interaction)
        self.assertIn("window.addEventListener('pointermove'", interaction)
        self.assertIn("editor.commands.handleKeydown(event)", interaction)
        self.assertIn("DragGesture.movementPointer", interaction)
        self.assertIn("editor.position.updateItemDrag(editor.drag, move)", interaction)
        self.assertIn("SsvgModel.moveItem", position)
        self.assertNotIn("canvas.addEventListener('pointermove'", editor)

    def test_render_controls_and_svg_factory_are_shared(self):
        editor = source("ssvg/editor.js")
        controls = source("ssvg/editor/controls.js")
        svg_primitive = source("ssvg/editor/svg.js")
        self.assertIn("new EditorControls(this)", editor)
        self.assertIn("return this.controls.renderOperationControls", editor)
        self.assertIn("return this.controls.renderAddControl", editor)
        self.assertIn("return this.controls.renderReorderHandle", editor)
        self.assertIn("from './editor/svg.js'", editor)
        self.assertIn("from './svg.js'", controls)
        self.assertIn("document.createElementNS", svg_primitive)
        self.assertNotIn("document.createElementNS", editor)
        self.assertIn("ssvg-operation-control", controls)
        self.assertIn("ssvg-add-control", controls)
        self.assertIn("ssvg-reorder-handle", controls)


    def test_keyboard_commands_are_owned_by_one_dispatcher(self):
        editor = source("ssvg/editor.js")
        interaction = source("ssvg/editor/interaction.js")
        commands = source("ssvg/editor/commands.js")
        self.assertIn("new EditorCommands(this)", editor)
        self.assertIn("editor.commands.handleKeydown(event)", interaction)
        self.assertIn("editor.commands.handleKeyup(event)", interaction)
        self.assertIn("ArrowLeft", commands)
        self.assertIn("editor.deleteSelected()", commands)
        self.assertIn("editor.duplicateSelected()", commands)
        self.assertIn("editor.finishAllParentSelection()", commands)
        self.assertNotIn("const directionByKey = {", editor)

    def test_forms_and_field_codecs_are_owned_by_one_service(self):
        editor = source("ssvg/editor.js")
        forms = source("ssvg/editor/forms.js")
        self.assertIn("new EditorForms(this)", editor)
        self.assertIn("return this.forms.open(context)", editor)
        self.assertIn("return this.forms.choices", editor)
        self.assertIn("return this.forms.valueAt(record, path)", editor)
        self.assertIn("return this.forms.setValueAt(record, path, value)", editor)
        self.assertIn("return this.forms.fieldValue(record, field)", editor)
        self.assertIn("return this.forms.decodeField(field, rawValue)", editor)
        self.assertIn("requires comma-separated numbers", forms)
        self.assertIn("editor context menu is not mounted", forms)

    def test_reorder_is_owned_by_one_shared_service(self):
        editor = source("ssvg/editor.js")
        reorder = source("ssvg/editor/reorder.js")
        self.assertIn("new EditorReorder(this)", editor)
        self.assertIn("return this.reorder.parentFor(record)", editor)
        self.assertIn("return this.reorder.begin(record, event)", editor)
        self.assertIn("return this.reorder.update(event)", editor)
        self.assertIn("SsvgModel.reorderBox", reorder)
        self.assertIn("SsvgModel.reorderItem", reorder)
        self.assertIn("SsvgModel.reindexMatrix", reorder)
        self.assertIn("SsvgModel.reindexSingleColumnTable", reorder)
        self.assertIn("SsvgModel.reindexLinearBoxes", reorder)

    def test_selection_mutation_is_owned_by_one_service(self):
        editor = source("ssvg/editor.js")
        workspace = source("ssvg/editor/workspace.js")
        selection = source("ssvg/editor/selection.js")
        self.assertIn("new EditorSelection()", editor)
        self.assertIn("return this.selection.records", editor)
        self.assertIn("return this.selection.linkRef", editor)
        self.assertIn("this.selection.toggleRecord(record.id)", editor)
        self.assertIn("this.selection.remapRecords(refMap)", editor)
        self.assertIn("editor.selection.clearRecords()", workspace)
        self.assertNotIn("this.selected = new Set", editor)
        self.assertNotIn("this.selected.add(", editor)
        self.assertNotIn("this.selected.delete(", editor)
        self.assertIn("selectLink(ref)", selection)

    def test_anchor_and_target_acquisition_are_shared_services(self):
        editor = source("ssvg/editor.js")
        anchors = source("ssvg/editor/anchors.js")
        targeting = source("ssvg/editor/targeting.js")
        self.assertIn("new EditorAnchors(this)", editor)
        self.assertIn("new EditorTargeting(this, this.anchors)", editor)
        self.assertIn("return this.anchors.sides(record)", editor)
        self.assertIn("return this.anchors.rule(record, side)", editor)
        self.assertIn("return this.targeting.acquireAnchor", editor)
        self.assertIn("return this.targeting.acquireLinkEndpoint", editor)
        self.assertIn("DensityAdaptiveTargeting.acquire", targeting)
        self.assertNotIn("DensityAdaptiveTargeting.acquire", editor)
        self.assertIn("SsvgAnchors.anchorPoint", anchors)

    def test_html_ui_primitives_converge_on_sdom(self):
        editor = source("ssvg/editor.js")
        workspace = source("ssvg/editor/workspace.js")
        diagnostics = source("ssvg/editor/diagnostics.js")
        menu = source("webgui/context_menu.js")
        for content in (editor, workspace, diagnostics, menu):
            for tag in ("button", "input", "select", "textarea", "option"):
                self.assertNotIn(f"document.createElement('{tag}')", content)
        self.assertIn("SDOM.button", editor)
        self.assertIn("SDOM.button", workspace)
        self.assertIn("SDOM.textarea", diagnostics)
        self.assertIn("SDOM.select", menu)
        self.assertIn("SDOM.input", menu)
        self.assertIn("SDOM.textarea", menu)



    def test_editor_uses_one_shared_drag_gesture_implementation(self):
        editor = source("ssvg/editor.js")
        interaction = source("ssvg/editor/interaction.js")
        position = source("ssvg/editor/position.js")
        drag = source("ssvg/core/drag.js")
        self.assertIn("DragGesture.beginPointer", editor)
        self.assertIn("DragGesture.movementPointer", interaction)
        self.assertIn("editor.position.updateItemDrag(editor.drag, move)", interaction)
        self.assertIn("SsvgModel.moveItem", position)
        self.assertNotIn("Math.hypot(dx, dy) < 4", editor)
        self.assertNotIn("setPointerCapture", editor)
        self.assertIn("captureTarget.setPointerCapture", drag)
        self.assertIn("client_delta", drag)

    def test_editor_mounts_exactly_one_context_menu_instance(self):
        editor = source("ssvg/editor.js")
        forms = source("ssvg/editor/forms.js")
        self.assertEqual(editor.count("document.createElement('webgui-context-menu')"), 1)
        self.assertIn("editor context menu is not mounted", forms)

    def test_editor_has_one_context_menu_implementation(self):
        editor = source("ssvg/editor.js")
        menu = source("webgui/context_menu.js")
        self.assertEqual(editor.count("document.createElement('webgui-context-menu')"), 1)
        self.assertIn("customElements.define(TAG, WebGuiContextMenuElement)", menu)
        self.assertNotIn("class WebGuiContextMenuElement", editor)

    def test_editor_geometry_and_link_paths_are_extracted(self):
        editor = source("ssvg/editor.js")
        geometry = source("ssvg/editor/geometry.js")
        self.assertIn("EditorGeometry.visualRecord", editor)
        self.assertIn("EditorGeometry.projectionBounds", editor)
        self.assertIn("EditorGeometry.clientToWorld", editor)
        self.assertIn("EditorGeometry.worldToClient", editor)
        self.assertIn("EditorGeometry.linkPath", editor)
        self.assertIn("EditorGeometry.orthogonalLinkPath", editor)
        self.assertIn("export function orthogonalLinkPath", geometry)
        self.assertNotIn("const bend = Math.max(40", editor)

    def test_workspace_view_and_persistence_logic_is_extracted_from_editor(self):
        editor = source("ssvg/editor.js")
        workspace = source("ssvg/editor/workspace.js")
        self.assertIn("new EditorWorkspace(this)", editor)
        self.assertIn("return this.workspace.persistedState()", editor)
        self.assertIn("return this.workspace.switchView(viewRef)", editor)
        self.assertIn("workspace_frames:", workspace)
        self.assertIn("SsvgPackageModel.createFrameForParentSet", workspace)
        self.assertIn("CanonicalLinkAdapter.rebuildDerivedLinks", workspace)
        self.assertNotIn("SsvgPackageModel.createFrameForParentSet(", editor)

    def test_browser_diagnostics_capture_and_copy_reports(self):
        editor = source("ssvg/editor.js")
        diagnostics = source("ssvg/editor/diagnostics.js")
        self.assertIn("new EditorDiagnostics", editor)
        self.assertIn("window.addEventListener('error'", diagnostics)
        self.assertIn("window.addEventListener('unhandledrejection'", diagnostics)
        self.assertIn("captureError(error", diagnostics)
        self.assertIn("STRUCTURE ERROR REPORT", diagnostics)
        self.assertIn("STRUCTURE BROWSER TEST REPORT", diagnostics)
        self.assertIn("Copy report", diagnostics)
        self.assertIn("navigator.clipboard.writeText", diagnostics)

    def test_browser_smoke_tests_cover_every_registered_projection_and_combined_workspace(self):
        diagnostics = source("ssvg/editor/diagnostics.js")
        self.assertIn("for (const descriptor of this.projectionRegistry.list())", diagnostics)
        self.assertIn("isolatedProjectionSmokeTest", diagnostics)
        self.assertIn("combined_workspace", diagnostics)
        self.assertIn("render produced no semantic elements", diagnostics)

    def test_flowchart_catalog_exposes_all_flow_and_state_node_types(self):
        catalog = source("ssvg/projections/flowchart/nodes/catalog.js")
        flow = source("ssvg/projections/flowchart/nodes/flow.js")
        state = source("ssvg/projections/flowchart/nodes/state.js")
        projection = source("ssvg/projections/flowchart/projection.js")
        for node_type in (
            "process", "decision", "fork", "merge", "join", "start", "end",
            "terminal", "delay", "input", "output", "subprocess",
        ):
            self.assertIn(f"'{node_type}'", catalog)
            self.assertIn(f"{node_type}:", flow)
        for node_type in ("button", "constant", "toggle", "slider"):
            self.assertIn(f"'{node_type}'", catalog)
            self.assertIn(f"{node_type}:", state)
        self.assertIn("FlowNodeGroup", projection)
        self.assertIn("StateNodeGroup", projection)

    def test_flowchart_node_types_have_semantic_color_palette(self):
        css = source("ssvg/editor.css")
        exporter = source("legacy/ssvg/export.js")
        for node_type in (
            "general", "process", "decision", "fork", "merge", "join",
            "start", "end", "delay", "input", "output", "subprocess",
            "button", "constant", "toggle", "slider",
        ):
            selector = f'[data-type="{node_type}"]'
            self.assertIn(selector, css)
            self.assertIn(selector, exporter)
        self.assertIn("State sources share a blue family", css)

    def test_camera_zoom_does_not_change_semantic_link_projection(self):
        editor = source("ssvg/editor.js")
        block = editor.split("  semanticZoomLevelForProjection(projection) {", 1)[1].split("\n  entityRepresentation(", 1)[0]
        self.assertIn("return 'property'", block)
        self.assertNotIn("this.view.zoom <", block)
        self.assertIn("mode === 'entity' || mode === 'property'", block)

    def test_item_labels_wrap_shrink_and_clip_inside_node(self):
        editor = source("ssvg/editor.js")
        self.assertIn("function wrapNodeLabel(", editor)
        self.assertIn("function fitNodeLabel(", editor)
        self.assertIn("preferredFontSize ?? 13", editor)
        self.assertIn("minFontSize ?? 9", editor)
        self.assertIn("maxLines ?? 4", editor)
        self.assertIn("const clipPath = svg('clipPath'", editor)
        self.assertIn("const tspan = svg('tspan'", editor)
        self.assertIn("data-label-clipped", editor)

    def test_child_subtree_group_gap_is_double_sibling_gap(self):
        layout = source("ssvg/core/auto_align_layout.js")
        self.assertIn("const siblingGap = Number(options.siblingGap ?? 18)", layout)
        self.assertIn("options.childGroupGap ?? siblingGap * 2", layout)
        self.assertIn("childGroupGap,", layout)

    def test_plain_node_pointerdown_selects_before_canvas_drag_capture(self):
        editor = source("ssvg/editor.js")
        block = editor.split("group.addEventListener('pointerdown'", 1)[1].split("\n    });", 1)[0]
        self.assertIn("if (!event.ctrlKey && !event.shiftKey)", block)
        self.assertIn("this.selection.replaceRecords([record.id])", block)
        self.assertIn("this.refreshSelectionVisual()", block)
        self.assertLess(
            block.index("this.selection.replaceRecords([record.id])"),
            block.index("DragGesture.beginPointer"),
        )

    def test_click_selection_outline_is_always_mounted_and_css_driven(self):
        editor = source("ssvg/editor.js")
        css = source("ssvg/editor.css")
        self.assertIn("group.append(itemShape('ssvg-selection-outline'))", editor)
        self.assertIn("if (!reference) {", editor)
        self.assertIn(".ssvg-item.selected>.ssvg-selection-outline", css)
        self.assertIn(".ssvg-box.selected>.ssvg-selection-outline", css)

    def test_auto_align_packs_complete_all_on_subtree_envelopes(self):
        layout = source("ssvg/core/auto_align_layout.js")
        self.assertIn("function packAutoAlignedSubtrees(", layout)
        self.assertIn("children.every(child => child.auto_align_enabled === true)", layout)
        self.assertIn("const childTrees = children.map(child =>", layout)
        self.assertIn("packAutoAlignedSubtrees(", layout)

    def test_selection_outline_never_inherits_item_fill(self):
        css = source("ssvg/editor.css")
        self.assertIn(".ssvg-item>.ssvg-selection-outline,.ssvg-box>.ssvg-selection-outline{fill:none", css)
        self.assertIn('.ssvg-item[data-projection-type="flowchart"][data-type]>.ssvg-selection-outline', css)
        override = css.split('.ssvg-item[data-projection-type="flowchart"][data-type]>.ssvg-selection-outline', 1)[1]
        self.assertIn("fill:none", override.split("}", 1)[0])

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

    def test_clear_detaches_imported_cw_source_and_pending_persist(self):
        editor = source("ssvg/editor.js")
        reset = editor.split("  reset() {", 1)[1].split("\n  index() {", 1)[0]
        self.assertIn("this.cwSource = null", reset)
        self.assertIn("this.workspace.pendingPersist = null", reset)
        self.assertIn("clearTimeout(this.persistTimer)", reset)

    def test_cw_io_supports_cwpkg_packages(self):
        surface = source("surfaces/ssvg2d.js")
        app = (ROOT / "app.py").read_text(encoding="utf-8")
        self.assertIn("cwPicker.accept = '.cwpkg,application/zip'", surface)
        self.assertIn("Supported: .cwpkg", surface)
        self.assertIn("file.name.replace(/\\.(?:cwpkg|zip)$/i", surface)
        self.assertIn(".cwpkg", surface)
        self.assertIn('filename.endswith(".cwpkg")', app)

    def test_ssvg_surface_imports_and_exports_canonical_cw_packages(self):
        surface = source("surfaces/ssvg2d.js")
        editor = source("ssvg/editor.js")
        self.assertIn("importButton.textContent = 'Open'", surface)
        self.assertIn("exportButton.textContent = 'Save'", surface)
        self.assertIn("readZipEntries", surface)
        self.assertIn("/api/cw/projection", surface)
        self.assertIn("/api/cw/model/replace", surface)
        self.assertIn("/api/cw/export", surface)
        self.assertIn("importCanonicalCw(cwDocument, source = {})", editor)
        self.assertIn("document.cw = structuredClone(cwDocument)", editor)
        self.assertIn("CanonicalLinkAdapter.attach(document, owner.id, property.id", editor)
        self.assertIn("source_record: sourceRecord", editor)
        self.assertIn("target_record: targetRecord", editor)
        self.assertIn("typeof parentRef !== 'string' || typeof childRef !== 'string'", editor)
        self.assertIn("Export CW requires a CW package import", surface)

    def test_export_strips_editor_chrome(self):
        exporter = source("legacy/ssvg/export.js")
        self.assertIn(".ssvg-operation-control", exporter)
        self.assertIn(".ssvg-selection-outline", exporter)
        self.assertIn("contentBoundsForRefs", exporter)
        self.assertIn("serializeParentSvg", exporter)
        self.assertIn("ssvg.json", exporter)


    def test_explicit_links_render_above_semantic_elements(self):
        renderer = source("ssvg/editor/render.js")
        editor = source("ssvg/editor.js")
        self.assertLess(
            renderer.index("const rendered = editor.renderItem(item)"),
            renderer.index("const rendered = editor.renderLink(link, recordMap)"),
        )
        self.assertLess(
            renderer.index("const rendered = editor.renderLink(link, recordMap)"),
            renderer.index("const handles = editor.renderChildGroupHandles"),
        )
        self.assertIn("CanonicalLinkAdapter", editor)

    def test_projection_registry_accepts_box_only_grammars(self):
        registry = source("ssvg/core/projection_registry.js")
        self.assertIn("const hasBoxes = descriptor.box_types", registry)
        self.assertIn("if (!hasItems && !hasBoxes)", registry)

    def test_first_five_projection_modules_exist(self):
        index = source("ssvg/projections/index.js")
        for projection in ("matrix", "schema", "timeline"):
            self.assertTrue((STATIC / "ssvg" / "projections" / f"{projection}.js").exists(), projection)
        for projection in ("mindmap", "flowchart"):
            self.assertTrue((STATIC / "ssvg" / "projections" / projection / "index.js").exists(), projection)
        for export_name in (
            "MindmapProjection",
            "MatrixProjection",
            "SchemaProjection",
            "FlowchartProjection",
            "TimelineProjection",
        ):
            self.assertIn(export_name, index)
        self.assertNotIn("RelationalSchemaProjection", index)

    def test_3d_surface_is_frozen_and_hidden(self):
        surface = source("surfaces/cw3d.js")
        self.assertIn("src = '/3d'", surface)
        self.assertIn("hidden: true", surface)
        legacy = source("bootstrap3d.js")
        self.assertIn("import './structure_render_batch.js';", legacy)


if __name__ == "__main__":
    unittest.main()
