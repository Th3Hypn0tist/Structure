import { SsvgModel } from './core/model.js';
import { cwNavigation } from '../cw/navigation.js';
import { createGeneral, renameGeneral, deleteLeafGeneral, duplicateLeafGeneral } from '../cw/authoring.js';
import { CwNavigationPanel } from '../cw/navigation_panel.js';
import { WebSvgAnchors } from '../websvg/anchors.js';
import { BoxLayout } from '../websvg/box_layout.js';
import { AutoAlignLayout } from '../websvg/layout/auto_align.js';
import { AutoAlignGraph } from '../websvg/layout/graph.js';
import { AutoAlignDrag } from '../websvg/layout/drag.js';
import { DragGesture } from '../websvg/editor/drag.js';
import { FloatingGraph } from './core/floating_graph.js';
import { SemanticCommands } from './core/semantic_commands.js';
import { CanonicalLinkAdapter } from './core/canonical_link_adapter.js';
import { NodeFlowCompatibility } from './core/node_flow_compatibility.js';
import { ProjectionRegistry } from './projections/index.js';
import { FlowchartProjection } from './projections/flowchart/index.js';
import { SDOM } from '../webgui/sdom.js';
import '../webgui/context_menu.js';
import { SsvgPackageModel } from './core/package_model.js';
import { EditorDiagnostics } from './editor/diagnostics.js';
import { EditorWorkspace } from './editor/workspace.js';
import * as EditorGeometry from '../websvg/geometry.js';
import { EditorAnchors } from './editor/anchors.js';
import { EditorTargeting } from './editor/targeting.js';
import { EditorSelection } from '../websvg/editor/selection.js';
import { EditorReorder } from './editor/reorder.js';
import { EditorForms } from './editor/forms.js';
import { EditorCommands } from './editor/commands.js';
import { EditorControls } from '../websvg/editor/controls.js';
import { svg } from '../websvg/svg.js';
import { EditorInteraction } from './editor/interaction.js';
import { EditorRenderer } from '../websvg/editor/render.js';
import { EditorAddMenu } from './editor/add_menu.js';
import { EditorPosition } from '../websvg/editor/position.js';
import '../structure_brand.js';

function sideOffset(record, side) {
  const horizontal = Math.max(180, record.w / 2 + 110);
  const vertical = Math.max(110, record.h / 2 + 80);
  if (side === 'left') return [-horizontal, 0];
  if (side === 'right') return [horizontal, 0];
  if (side === 'top') return [0, -vertical];
  return [0, vertical];
}

function oppositeAnchorSide(side) {
  const resolved = AutoAlignGraph.normalizeOutputAnchor(side);
  if (resolved === 'left') return 'right';
  if (resolved === 'right') return 'left';
  if (resolved === 'top') return 'bottom';
  return 'top';
}

function estimatedTextWidth(text, fontSize) {
  return String(text ?? '').length * Number(fontSize) * 0.58;
}

function wrapNodeLabel(text, maxWidth, fontSize) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];

  const lines = [];
  let line = '';

  const pushBrokenWord = word => {
    let chunk = '';
    for (const char of word) {
      const candidate = chunk + char;
      if (chunk && estimatedTextWidth(candidate, fontSize) > maxWidth) {
        lines.push(chunk);
        chunk = char;
      } else {
        chunk = candidate;
      }
    }
    return chunk;
  };

  for (const word of words) {
    if (estimatedTextWidth(word, fontSize) > maxWidth) {
      if (line) {
        lines.push(line);
        line = '';
      }
      line = pushBrokenWord(word);
      continue;
    }

    const candidate = line ? `${line} ${word}` : word;
    if (line && estimatedTextWidth(candidate, fontSize) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitNodeLabel(text, width, height, options = {}) {
  const paddingX = Number(options.paddingX ?? 14);
  const paddingY = Number(options.paddingY ?? 8);
  const preferredFontSize = Number(options.preferredFontSize ?? 13);
  const minFontSize = Number(options.minFontSize ?? 9);
  const lineHeightRatio = Number(options.lineHeightRatio ?? 1.15);
  const hardMaxLines = Math.max(1, Number(options.maxLines ?? 4));
  const maxWidth = Math.max(1, Number(width) - paddingX * 2);
  const maxHeight = Math.max(1, Number(height) - paddingY * 2);

  for (let fontSize = preferredFontSize; fontSize >= minFontSize; fontSize -= 1) {
    const lineHeight = fontSize * lineHeightRatio;
    const maxLines = Math.max(1, Math.min(hardMaxLines, Math.floor(maxHeight / lineHeight)));
    const lines = wrapNodeLabel(text, maxWidth, fontSize);
    if (lines.length <= maxLines) {
      return { lines, fontSize, lineHeight, paddingX, paddingY, clipped: false };
    }
  }

  const fontSize = minFontSize;
  const lineHeight = fontSize * lineHeightRatio;
  const maxLines = Math.max(1, Math.min(hardMaxLines, Math.floor(maxHeight / lineHeight)));
  const lines = wrapNodeLabel(text, maxWidth, fontSize).slice(0, maxLines);
  return { lines, fontSize, lineHeight, paddingX, paddingY, clipped: true };
}

function nodeLabelClipId(recordRef) {
  return `ssvg-label-clip-${String(recordRef).replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

export class SsvgEditor {
  constructor(root, { persistedState = null, onPersist = null, diagnostics = true } = {}) {
    this.root = root;
    this.document = SsvgModel.createDocument();
    this.geometry = new Map();
    this.selection = new EditorSelection();
    this.drag = null;
    this.reorderDrag = null;
    this.panDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
    this.hoverAnchorId = null;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.projectionSequence = 0;
    this.cwSource = null;
    this.cwNavigation = null;
    this.cwFocus = null;
    this.cwViewStates = new Map();
    this.cwNavigationPanel = new CwNavigationPanel(this);
    this.palette = null;
    this.contextMenu = null;
    this.onPersist = typeof onPersist === 'function' ? onPersist : null;
    this.persistTimer = null;
    this.lastPersistedJson = null;
    this.flowRuntimeState = null;
    this.flowTrace = { nodes: new Set(), links: new Set(), token: null };
    this.diagnostics = new EditorDiagnostics(this, {
      enabled: diagnostics !== false,
      createTestEditor: host => new SsvgEditor(host, { diagnostics: false }),
      projectionRegistry: ProjectionRegistry,
      model: SsvgModel,
    });

    // Workspace projection state. Canonical semantics remain in this.document.
    // All is always available; user Frames are clarity/link-authoring views over
    // selected existing Parents.
    this.workspaceManifest = SsvgPackageModel.createPackage();
    this.workspaceFrames = new Map();
    this.allView = SsvgPackageModel.createAllView();
    this.activeViewRef = 'all';
    this.parentSelection = new Set();
    this.workspace = new EditorWorkspace(this);
    this.anchors = new EditorAnchors(this);
    this.targeting = new EditorTargeting(this, this.anchors);
    this.reorder = new EditorReorder(this);
    this.forms = new EditorForms(this);
    this.commands = new EditorCommands(this);
    this.controls = new EditorControls(this);
    this.interaction = new EditorInteraction(this);
    this.renderer = new EditorRenderer(this);
    this.addMenu = new EditorAddMenu(this);
    this.position = new EditorPosition(this);

    if (persistedState) this.restorePersistedState(persistedState);
    this.buildUi();
    this.diagnostics.installGlobalErrorCapture();
    this.render();
    this.lastPersistedJson = JSON.stringify(this.persistedState());
  }

  get selected() {
    return this.selection.records;
  }

  get selectedLinkRef() {
    return this.selection.linkRef;
  }

  persistedState() {
    return this.workspace.persistedState();
  }

  restorePersistedState(state) {
    return this.workspace.restorePersistedState(state);
  }

  schedulePersist() {
    return this.workspace.schedulePersist();
  }

  buildUi() {
    this.root.className = 'ssvg-surface';

    this.toolbar = document.createElement('div');
    this.toolbar.className = 'ssvg-toolbar';
    this.toolbar.append(document.createElement('structure-brand'));

    const spacer = document.createElement('span');
    spacer.className = 'spacer';
    this.toolbar.append(spacer);
    this.toolbar.append(
      SDOM.button('Solve Hierarchy', {
        title: 'Solve hierarchy from the selected node',
        on: { click: event => this.solveHierarchyFromToolbar(event) },
      }),
      SDOM.button('Duplicate', { on: { click: () => this.duplicateSelected() } }),
      SDOM.button('Delete', { on: { click: () => this.deleteSelected() } }),
      SDOM.button('Clear', { on: { click: () => this.reset() } }),
    );

    const hint = document.createElement('span');
    hint.className = 'muted';
    hint.textContent = 'Shift = multiselect · All: dblclick empty = new Parent · Ctrl+Shift-select 2+ Parents = open/create Frame · Frames: author links';
    this.toolbar.append(hint);

    this.viewTabs = document.createElement('div');
    this.viewTabs.className = 'ssvg-view-tabs';
    this.renderViewTabs();

    this.canvas = svg('svg', { class: 'ssvg-canvas', tabindex: '0' });

    const defs = svg('defs');
    const flowArrow = svg('marker', {
      id: 'ssvg-flow-arrow',
      viewBox: '0 0 10 10',
      refX: 9,
      refY: 5,
      markerWidth: 6,
      markerHeight: 6,
      orient: 'auto-start-reverse',
      markerUnits: 'strokeWidth',
    });
    flowArrow.append(svg('path', {
      d: 'M 0 0 L 10 5 L 0 10 z',
      class: 'ssvg-flow-arrowhead',
    }));
    defs.append(flowArrow);

    this.world = svg('g');
    this.canvas.append(defs, this.world);
    this.status = document.createElement('div');
    this.status.className = 'ssvg-status';

    this.contextMenu = document.createElement('webgui-context-menu');

    this.diagnosticDock = document.createElement('div');
    this.diagnosticDock.className = 'ssvg-diagnostic-dock';

    this.browserTestsButton = SDOM.button('Browser tests', {
      title: 'Run isolated browser smoke tests for all registered projections',
      on: { click: () => this.diagnostics.runBrowserTests() },
    });
    this.browserTestsButton.className = 'ssvg-diagnostic-button';

    this.errorButton = SDOM.button('Errors (0)', {
      title: 'Open all captured Structure browser/runtime errors',
      on: { click: () => this.diagnostics.openErrorReport() },
    });
    this.errorButton.className = 'ssvg-diagnostic-button ssvg-error-button';
    this.diagnostics.attachErrorButton(this.errorButton);

    // Deliberately vertical: Browser tests above Errors in the bottom-right corner.
    this.diagnosticDock.append(this.browserTestsButton, this.errorButton);

    this.root.replaceChildren(
      this.canvas,
      this.toolbar,
      this.viewTabs,
      this.status,
      this.diagnosticDock,
      this.contextMenu,
      this.cwNavigationPanel.host,
    );
    this.bindCanvas();
    this.cwNavigationPanel.render(this.cwNavigation?.absRefs.length ? this.cwNavigation : null, this.cwFocus);
    this.setStatus('Double-click empty canvas to create a projection');
  }

  renderViewTabs() {
    return this.workspace.renderViewTabs();
  }

  activeFrame() {
    return this.workspace.activeFrame();
  }

  visibleProjectionRefs() {
    return this.workspace.visibleProjectionRefs();
  }

  isProjectionVisible(projectionRef) {
    return this.workspace.isProjectionVisible(projectionRef);
  }

  persistActiveViewPlacements() {
    return this.workspace.persistActiveViewPlacements();
  }

  applyViewPlacements(viewRef) {
    return this.workspace.applyViewPlacements(viewRef);
  }

  switchView(viewRef) {
    return this.workspace.switchView(viewRef);
  }

  parentProjectionForRecord(record) {
    return this.workspace.parentProjectionForRecord(record);
  }

  toggleAllParentSelection(record) {
    return this.workspace.toggleAllParentSelection(record);
  }

  finishAllParentSelection() {
    return this.workspace.finishAllParentSelection();
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  closePalette() {
    this.contextMenu?.close('cancel');
    this.palette = null;
  }

  openContextMenu(context) {
    return this.forms.open(context);
  }

  showPalette(clientX, clientY, title, choices, choose) {
    return this.forms.choices(clientX, clientY, title, choices, choose);
  }

  addProjection(type, origin, { seedType = null } = {}) {
    if (this.cwSource?.source_id) {
      this.setStatus('CW authoring: standalone SSVG projection seeds are not canonical Entities');
      return null;
    }
    if (this.activeViewRef !== 'all') {
      this.setStatus('Parents can be created only in All');
      return null;
    }
    const descriptor = ProjectionRegistry.get(type);
    const id = `projection_${String(++this.projectionSequence).padStart(3, '0')}`;
    const frame = SsvgModel.addFrame(this.document, { id: `${id}_frame`, split: null, gap: 12, padding: 20 });
    const group = SsvgModel.addGroup(this.document, { id: `${id}_group`, parent_ref: frame.id, label: descriptor.label });
    const projection = {
      id,
      type,
      frame_ref: frame.id,
      group_ref: group.id,
      origin: [origin?.x ?? 0, origin?.y ?? 0],
      child_group_positions: {},
      child_group_settings: {},
      ...(descriptor.matrix ? {
        matrix_link_type_ref: descriptor.matrix.default_link_type ?? 'relation',
      } : {}),
    };
    this.document.projections.push(projection);
    SsvgPackageModel.addParent(this.workspaceManifest, {
      id: projection.id,
      label: descriptor.label,
      projection_type: projection.type,
    });
    SsvgPackageModel.setAllPlacement(this.allView, projection.id, {
      x: projection.origin[0],
      y: projection.origin[1],
      scale: 1,
    });
    const rootRef = descriptor.seed(
      this.document,
      projection,
      seedType ? { item_type: seedType } : {},
    );
    projection.root_ref = rootRef ?? null;
    this.selection.replaceRecords(rootRef ? [rootRef] : []);
    this.hoverAnchorId = null;
    this.render();
    this.renderViewTabs();
    this.setStatus(`added ${seedType ?? descriptor.label}`);
    return projection;
  }

  selectedHierarchyRoot() {
    const ref = this.selection.singleRecordRef();
    if (!ref) return null;
    const record = this.index().get(ref)?.record ?? null;
    if (record?.kind !== 'item') return null;
    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    return projection && grammar?.graph ? { record, projection, grammar } : null;
  }

  hierarchyLinkTypesFrom(root, projection) {
    const outgoing = this.document.links.filter(link =>
      link.projection_ref === projection.id
      && link.source_ref === root.id
      && typeof link.link_type === 'string'
      && link.link_type
    );
    return [...new Set(outgoing.map(link => link.link_type))]
      .sort((a, b) => a.localeCompare(b));
  }

  hierarchySubtree(root, projection, linkType) {
    const byId = new Map(
      AutoAlignGraph.projectionItems(this.document, projection).map(item => [item.id, item]),
    );
    const outgoing = new Map();
    for (const link of this.document.links) {
      if (
        link.projection_ref !== projection.id
        || link.link_type !== linkType
        || !byId.has(link.source_ref)
        || !byId.has(link.target_ref)
      ) continue;
      if (!outgoing.has(link.source_ref)) outgoing.set(link.source_ref, []);
      outgoing.get(link.source_ref).push(link);
    }
    for (const links of outgoing.values()) {
      links.sort((a, b) =>
        AutoAlignGraph.compareItems(byId.get(a.target_ref), byId.get(b.target_ref))
        || String(a.id).localeCompare(String(b.id))
      );
    }

    const parentByChild = new Map();
    const nodes = new Map([[root.id, root]]);
    const queue = [root.id];
    while (queue.length) {
      const sourceRef = queue.shift();
      for (const link of outgoing.get(sourceRef) ?? []) {
        if (nodes.has(link.target_ref)) continue;
        const target = byId.get(link.target_ref);
        if (!target) continue;
        parentByChild.set(target.id, sourceRef);
        nodes.set(target.id, target);
        queue.push(target.id);
      }
    }
    return { nodes: [...nodes.values()], parentByChild };
  }

  chooseHierarchyOrientation(root, projection, linkType, clientX, clientY) {
    this.showPalette(
      clientX,
      clientY,
      'Hierarchy direction',
      [
        { id: 'horizontal', label: 'Horizontal', detail: 'parent → child left to right' },
        { id: 'vertical', label: 'Vertical', detail: 'parent → child top to bottom' },
      ],
      choice => this.solveHierarchy(root, projection, linkType, choice.id),
    );
  }

  solveHierarchyFromToolbar(event) {
    const context = this.selectedHierarchyRoot();
    if (!context) {
      this.setStatus('Solve Hierarchy requires exactly one selected graph node');
      return false;
    }

    const { record: root, projection } = context;
    const types = this.hierarchyLinkTypesFrom(root, projection);
    if (!types.length) {
      this.setStatus('Solve Hierarchy: selected node has no outgoing Link types');
      return false;
    }

    const rect = event?.currentTarget?.getBoundingClientRect?.();
    const x = rect ? rect.left : 24;
    const y = rect ? rect.bottom : 24;

    const chooseOrientation = linkType =>
      this.chooseHierarchyOrientation(root, projection, linkType, x, y);

    if (types.length === 1) {
      chooseOrientation(types[0]);
      return true;
    }

    this.showPalette(
      x,
      y,
      'Hierarchy topology',
      types.map(type => ({
        id: type,
        label: type,
        detail: `${this.document.links.filter(link =>
          link.projection_ref === projection.id
          && link.source_ref === root.id
          && link.link_type === type
        ).length} outgoing`,
      })),
      choice => chooseOrientation(choice.id),
    );
    return true;
  }

  solveHierarchy(root, projection, linkType, orientation) {
    const grammar = ProjectionRegistry.get(projection.type);
    if (!grammar?.graph) throw new Error('Solve Hierarchy requires a graph projection');
    if (!root || root.projection_ref !== projection.id) {
      throw new Error('Solve Hierarchy root must belong to the projection');
    }
    if (typeof linkType !== 'string' || !linkType) {
      throw new Error('Solve Hierarchy requires primary Link type');
    }
    if (!['horizontal', 'vertical'].includes(orientation)) {
      throw new Error('Solve Hierarchy requires horizontal or vertical direction');
    }

    const { nodes, parentByChild } = this.hierarchySubtree(root, projection, linkType);
    if (nodes.length < 2) {
      this.setStatus(`Solve Hierarchy: no ${linkType} subtree below ${root.label}`);
      return false;
    }

    const nodeIds = new Set(nodes.map(node => node.id));
    const previousGroupPositions = structuredClone(projection.child_group_positions ?? {});
    const previousState = new Map(nodes.map(item => [item.id, {
      output_anchor: item.output_anchor,
      auto_align_enabled: item.auto_align_enabled,
      auto_align_position: Array.isArray(item.auto_align_position)
        ? [...item.auto_align_position]
        : item.auto_align_position ?? null,
      order: item.order,
      primary_link_type_ref: item.primary_link_type_ref,
    }]));

    try {
      const side = orientation === 'horizontal' ? 'right' : 'bottom';
      const childrenByParent = AutoAlignGraph.childrenByParent(nodes, parentByChild);

      // The selected node defines this solved subtree's topology. Every source
      // node in the traversed tree receives the same node-local primary type;
      // unrelated graph regions are untouched.
      for (const item of nodes) {
        if ((childrenByParent.get(item.id) ?? []).length) {
          item.primary_link_type_ref = linkType;
        }
      }

      for (const child of nodes) {
        if (!parentByChild.has(child.id)) continue;
        child.output_anchor = side;
        child.auto_align_enabled = true;
        child.auto_align_position = null;
      }

      for (const children of childrenByParent.values()) {
        children
          .sort(AutoAlignGraph.compareItems)
          .forEach((item, index) => {
            item.order = index;
          });
      }

      // Reset only layout-handle offsets owned by this subtree. Other trees in
      // the same projection keep their authored group transforms.
      for (const parentRef of childrenByParent.keys()) {
        delete projection.child_group_positions?.[parentRef];
      }

      // Validation uses the normal graph layout engine, now driven by the
      // node-local primary link types. Nodes outside this subtree retain their
      // existing topology and authored geometry.
      AutoAlignLayout.layoutProjection(this.document, projection, grammar);

      // The selected root stays exactly where the user placed it.
      if (root.id !== projection.root_ref) {
        const solved = AutoAlignLayout.layoutProjection(this.document, projection, grammar).get(root.id);
        if (solved) {
          const dx = Number(root.x ?? 0) - solved.x;
          const dy = Number(root.y ?? 0) - solved.y;
          for (const item of nodes) {
            if (item.id === root.id) continue;
            const rect = this.geometry.get(item.id);
            if (rect) {
              item.x = Number(rect.x) + dx;
              item.y = Number(rect.y) + dy;
            }
          }
        }
      }
    } catch (error) {
      projection.child_group_positions = previousGroupPositions;
      for (const item of nodes) {
        const state = previousState.get(item.id);
        if (!state) continue;
        item.output_anchor = state.output_anchor;
        item.auto_align_enabled = state.auto_align_enabled;
        item.auto_align_position = state.auto_align_position;
        item.order = state.order;
        if (state.primary_link_type_ref === undefined) delete item.primary_link_type_ref;
        else item.primary_link_type_ref = state.primary_link_type_ref;
      }
      this.setStatus(error?.message ?? 'Solve Hierarchy failed');
      return false;
    }

    this.render();
    this.setStatus(
      `Hierarchy solved · ${root.label} · ${linkType} · ${orientation}`,
    );
    return true;
  }

  openCwGeneralForm(explicitParentRef = null) {
    const parentRef = explicitParentRef ?? this.cwFocus?.ref;
    if (!parentRef || !this.cwNavigation?.absRefs.includes(parentRef)) {
      this.setStatus('Create General requires a selected #ABS abstraction');
      return null;
    }
    return this.openContextMenu({
      id: 'cw-add-general',
      kind: 'form',
      title: 'New General node',
      fields: [{ id: 'name', label: 'Name', type: 'text', value: '' }],
      submitLabel: 'Create',
      onSubmit: values => {
        if (!String(values.name ?? '').trim()) {
          this.setStatus('General node name cannot be empty');
          return false;
        }
        try {
          return Boolean(this.addCwGeneral(values.name, parentRef));
        } catch (error) {
          this.setStatus(`CW Create rejected: ${error.message}`);
          return false;
        }
      },
    });
  }

  addCwGeneral(rawName, explicitParentRef = null) {
    const parentRef = explicitParentRef ?? this.cwFocus?.ref;
    if (!parentRef || !this.cwNavigation?.absRefs.includes(parentRef)) {
      this.setStatus('Create General requires a selected #ABS abstraction');
      return null;
    }

    const { model, entity_ref } = createGeneral(this.document.cw, parentRef, rawName);
    const active = this.cwSource;
    // Node-local anchor authoring enters that node's own MEMBERS view,
    // where the newly created canonical child is actually visible.
    const focusRef = explicitParentRef ?? this.cwFocus?.ref ?? parentRef;
    const memberCount = cwNavigation(model).members(focusRef).length;
    this.importCanonicalCw(model, {
      ...active,
      focus_ref: focusRef,
      focus_page: focusRef === parentRef
        ? Math.max(0, Math.ceil(memberCount / 48) - 1)
        : this.cwFocus?.page ?? 0,
    });
    this.setStatus(`General created · ${entity_ref} · Save to export the updated CW package`);
    return entity_ref;
  }

  showCwFocus(ref, page = 0) {
    if (!this.cwSource?.source_id) return;
    // Only the derived visible projection changes. The complete canonical model is retained.
    this.importCanonicalCw(this.document.cw, {
      ...this.cwSource,
      focus_ref: ref,
      focus_page: page,
    });
  }

  captureCwView() {
    if (!this.cwSource?.source_id || !this.cwFocus) return;
    const projection = this.document.projections?.[0];
    if (!projection) return;
    const idToEntity = new Map(this.document.items.map(item => [item.id, item.entity_ref]));
    const byEntity = Object.fromEntries(this.document.items
      .filter(item => item.entity_ref)
      .map(item => [item.entity_ref, {
        x: item.x, y: item.y, output_anchor: item.output_anchor,
        auto_align_enabled: item.auto_align_enabled,
        auto_align_position: item.auto_align_position,
        primary_link_type_ref: item.primary_link_type_ref ?? null,
      }]));
    const remapGroups = groups => Object.fromEntries(
      Object.entries(groups ?? {})
        .filter(([id]) => idToEntity.has(id))
        .map(([id, value]) => [idToEntity.get(id), structuredClone(value)]));
    this.cwViewStates.set(JSON.stringify([
      this.cwSource.source_id, this.cwFocus.ref, this.cwFocus.page,
    ]), {
      origin: structuredClone(projection.origin),
      items: byEntity,
      child_group_positions: remapGroups(projection.child_group_positions),
      child_group_settings: remapGroups(projection.child_group_settings),
    });
  }

  importCanonicalCw(cwDocument, source = {}) {
    if (!cwDocument || typeof cwDocument !== 'object' || !Array.isArray(cwDocument.entities)) {
      throw new Error('CW import requires a canonical document with entities');
    }

    if (this.cwSource?.source_id && this.cwSource.source_id === source.source_id) {
      this.captureCwView();
    } else if (source.source_id !== this.cwSource?.source_id) {
      this.cwViewStates.clear();
    }

    const navigation = cwNavigation(cwDocument);
    const hasAbstractions = navigation.absRefs.length > 0;
    const requestedRef = source.focus_ref;
    const focusRef = hasAbstractions
      ? (navigation.byRef.has(requestedRef) && navigation.absRefs.includes(requestedRef)
        ? requestedRef : navigation.roots[0])
      : null;
    const focus = focusRef ? navigation.view(focusRef, source.focus_page ?? 0) : null;
    const projectedEntities = focus
      ? focus.refs.map(ref => navigation.byRef.get(ref))
      : cwDocument.entities;
    const document = SsvgModel.createDocument();
    document.cw = structuredClone(cwDocument);

    const id = 'projection_001';
    const frame = SsvgModel.addFrame(document, {
      id: `${id}_frame`,
      split: null,
      gap: 12,
      padding: 20,
    });
    const group = SsvgModel.addGroup(document, {
      id: `${id}_group`,
      parent_ref: frame.id,
      label: source.name ?? 'CW',
    });
    const projection = {
      id,
      type: 'flowchart',
      frame_ref: frame.id,
      group_ref: group.id,
      root_ref: null,
      origin: [0, 0],
      child_group_positions: {},
      child_group_settings: {},
      // Rebuildable layout input only. Canonical MEMBERS remains the sole
      // membership authority; these pairs are not CW Link Properties.
      ...(focus ? { layout_topology: {
        source: 'cw-members',
        pairs: focus.refs.slice(1).map((_, index) => ({
          source_ref: 'cw_item_0001',
          target_ref: `cw_item_${String(index + 2).padStart(4, '0')}`,
        })),
      } } : {}),
    };
    document.projections.push(projection);

    const byEntityRef = new Map();
    projectedEntities.forEach((entity, index) => {
      if (!entity || typeof entity.id !== 'string' || !entity.id) {
        throw new Error(`CW import Entity at index ${index} has no canonical id`);
      }
      const itemType = FlowchartProjection.canonicalItemType(entity);
      const definition = FlowchartProjection.item_types[itemType];
      const defaults = structuredClone(definition?.defaults ?? {});
      const item = SsvgModel.addItem(document, {
        ...defaults,
        id: `cw_item_${String(index + 1).padStart(4, '0')}`,
        projection_ref: projection.id,
        parent_ref: projection.group_ref,
        item_type: itemType,
        label: typeof entity.name === 'string' && entity.name ? entity.name : (defaults.label ?? entity.id),
        anchors: [...(definition?.anchors ?? ['top', 'right', 'bottom', 'left'])],
        output_anchor: 'right',
        auto_align_enabled: true,
        auto_align_position: null,
        x: focus ? (index === 0 ? 0 : 280 + ((index - 1) % 3) * 245) : (index % 4) * 240,
        y: focus ? (index === 0 ? 0 : (Math.floor((index - 1) / 3) - 3) * 92) : Math.floor(index / 4) * 110,
        w: Number(defaults.w ?? 150),
        h: Number(defaults.h ?? 48),
        entity_ref: entity.id,
        data: {
          ...structuredClone(defaults.data ?? {}),
          entity_type_ref: entity.entity_type_ref ?? null,
        },
      });
      byEntityRef.set(entity.id, item);
    });

    const incomingParent = new Set();
    for (const owner of cwDocument.entities) {
      for (const property of owner.properties ?? []) {
        if (
          property?.property_type_ref !== 'link'
          || !property.value
          || typeof property.value.link_type_ref !== 'string'
        ) continue;
        const parentRef = property.value.parent_ref;
        const childRef = property.value.child_ref;
        if (typeof parentRef !== 'string' || typeof childRef !== 'string') continue;

        const sourceRecord = byEntityRef.get(parentRef);
        const targetRecord = byEntityRef.get(childRef);
        if (!sourceRecord || !targetRecord) continue;

        const linkType = property.value.link_type_ref;
        // A canonical CW parent relation is also the visual hierarchy used by
        // the shared AutoAlignGraph layout. Without this node-local primary
        // topology designation, imported nodes render parent links directly
        // but never acquire the child-group layout junction/handle.
        // CW remains the semantic authority; this is projection-only state.
        if (linkType === 'parent') sourceRecord.primary_link_type_ref = 'parent';
        if (NodeFlowCompatibility.managedLinkTypes(FlowchartProjection).has(linkType)) {
          NodeFlowCompatibility.assertPair(
            FlowchartProjection,
            sourceRecord,
            targetRecord,
            linkType,
          );
        }
        const isGraphTopologyLink = linkType === FlowchartProjection.graph?.topology_link_type;
        const graphSourceAnchor = isGraphTopologyLink
          ? AutoAlignGraph.normalizeOutputAnchor(targetRecord.output_anchor)
          : null;
        const sourceAnchor = linkType === 'parent'
          ? 'right'
          : graphSourceAnchor;
        const targetAnchor = linkType === 'parent'
          ? 'left'
          : graphSourceAnchor
            ? oppositeAnchorSide(graphSourceAnchor)
            : null;

        // Imported canonical Link Properties must be attached through the
        // canonical adapter. This writes projection attachment state as well as
        // the derived runtime Link. A raw SsvgModel.addLink() would render only
        // until the next rebuildDerivedLinks(), after which the missing
        // projection state makes the Link disappear.
        CanonicalLinkAdapter.attach(document, owner.id, property.id, {
          projection_ref: projection.id,
          source_record: sourceRecord,
          target_record: targetRecord,
          source_anchor: sourceAnchor,
          target_anchor: targetAnchor,
        });
        if (linkType === 'parent') incomingParent.add(targetRecord.id);
      }
    }

    projection.root_ref = document.items.find(item => !incomingParent.has(item.id))?.id
      ?? document.items[0]?.id
      ?? null;

    const storedView = focus && this.cwViewStates.get(JSON.stringify([
      String(source.source_id ?? ''), focus.ref, focus.page,
    ]));
    if (storedView) {
      const byRef = new Map(document.items.map(item => [item.entity_ref, item]));
      const restoreGroups = groups => Object.fromEntries(
        Object.entries(groups ?? {})
          .filter(([entityRef]) => byRef.has(entityRef))
          .map(([entityRef, value]) => [byRef.get(entityRef).id, structuredClone(value)]));
      projection.child_group_positions = restoreGroups(storedView.child_group_positions);
      projection.child_group_settings = restoreGroups(storedView.child_group_settings);
      for (const item of document.items) {
        const saved = storedView.items?.[item.entity_ref];
        if (!saved) continue;
        item.x = Number(saved.x);
        item.y = Number(saved.y);
        item.output_anchor = saved.output_anchor;
        item.auto_align_enabled = saved.auto_align_enabled;
        item.auto_align_position = structuredClone(saved.auto_align_position);
        if (saved.primary_link_type_ref != null) item.primary_link_type_ref = saved.primary_link_type_ref;
      }
    }

    const bounds = this.canvas?.getBoundingClientRect?.() ?? null;
    if (bounds && Number.isFinite(bounds.width) && Number.isFinite(bounds.height)) {
      const center = this.clientToWorld(
        bounds.left + bounds.width / 2,
        bounds.top + bounds.height / 2,
      );
      projection.origin = storedView ? structuredClone(storedView.origin) : [center.x, center.y];
      // Root and visible MEMBERS are placed in the same world coordinate space.
      if (focus && !storedView) {
        for (const item of document.items.slice(1)) {
          item.x += center.x;
          item.y += center.y;
        }
      }
    }

    this.document = document;
    this.cwNavigation = navigation;
    this.cwFocus = focus;
    this.geometry = new Map();
    this.selection.clearRecords();
    this.selection.clearLink();
    if (projection.root_ref) this.selection.replaceRecords([projection.root_ref]);
    this.hoverAnchorId = null;
    this.drag = null;
    this.reorderDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
    this.projectionSequence = 1;
    this.cwSource = {
      source_id: String(source.source_id ?? ''),
      name: String(source.name ?? 'CW'),
    };

    this.workspaceManifest = SsvgPackageModel.createPackage();
    SsvgPackageModel.addParent(this.workspaceManifest, {
      id: projection.id,
      label: this.cwSource.name,
      projection_type: projection.type,
    });
    this.workspaceFrames = new Map();
    this.allView = SsvgPackageModel.createAllView();
    SsvgPackageModel.setAllPlacement(this.allView, projection.id, {
      x: projection.origin[0],
      y: projection.origin[1],
      scale: 1,
    });
    this.activeViewRef = 'all';
    this.parentSelection.clear();

    this.renderViewTabs();
    this.cwNavigationPanel.render(hasAbstractions ? navigation : null, focus);
    this.render();
    this.setStatus(focus
      ? `CW opened · ${cwDocument.entities.length} Entities · ${focus.ref} · ${focus.total_members} members (${focus.page + 1}/${focus.pages})`
      : `CW opened · ${cwDocument.entities.length} Entities`);
    return projection;
  }

  reset() {
    // Clear starts a genuinely empty workspace. An imported CW package binding
    // is part of the previous workspace and must not survive, otherwise the
    // next render tries to persist the empty document back into a stale/missing
    // mounted CW source.
    clearTimeout(this.persistTimer);
    this.persistTimer = null;
    this.workspace.pendingPersist = null;
    this.cwSource = null;
    this.cwNavigation = null;
    this.cwFocus = null;
    this.cwViewStates.clear();
    this.cwNavigationPanel.render(null, null);

    this.document = SsvgModel.createDocument();
    this.geometry = new Map();
    this.selection.clearRecords();
    this.drag = null;
    this.reorderDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
    this.selection.clearLink();
    this.hoverLinkRef = null;
    this.hoverAnchorId = null;
    this.projectionSequence = 0;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.workspaceManifest = SsvgPackageModel.createPackage();
    this.workspaceFrames = new Map();
    this.allView = SsvgPackageModel.createAllView();
    this.activeViewRef = 'all';
    this.parentSelection.clear();
    this.renderViewTabs();
    this.closePalette();
    this.render();
    this.setStatus('Double-click empty canvas to create a projection');
  }

  index() {
    return SsvgModel.index(this.document);
  }

  selectedElement() {
    const ref = this.selection.singleRecordRef();
    return ref ? this.index().get(ref)?.record ?? null : null;
  }

  projectionFor(record) {
    return this.document.projections.find(projection => projection.id === record?.projection_ref) ?? null;
  }

  isMasterNode(record) {
    const projection = this.projectionFor(record);
    return Boolean(projection && projection.root_ref === record?.id);
  }

  openProjectionSettings(projection) {
    const grammar = ProjectionRegistry.get(projection.type);
    const master = projection.root_ref ? this.index().get(projection.root_ref)?.record ?? null : null;
    return this.openContextMenu({
      id: 'projection-settings',
      kind: 'form',
      title: `${grammar.label} settings`,
      data: { projection_ref: projection.id },
      fields: [
        {
          id: 'label',
          label: 'Title',
          type: 'text',
          value: master?.label ?? grammar.label,
        },
        {
          id: 'semantic_zoom_mode',
          label: 'Semantic zoom',
          type: 'select',
          value: projection.semantic_zoom_mode ?? 'auto',
          options: [
            { value: 'auto', label: 'Auto' },
            { value: 'entity', label: 'Entity' },
            { value: 'property', label: 'Property' },
          ],
        },
        ...(grammar.matrix ? [{
          id: 'matrix_link_type_ref',
          label: 'Matrix Link type',
          type: 'text',
          value: projection.matrix_link_type_ref ?? grammar.matrix.default_link_type ?? 'relation',
        }] : []),
      ],
      submitLabel: 'Apply',
      onSubmit: values => {
        try {
          if (master) {
            if (master.kind === 'box' && master.role === 'table') {
              SemanticCommands.renameSchemaRecord(this.document, master, values.label);
            } else if (master.kind === 'box' && master.role === 'timeline') {
              SemanticCommands.renameTimelineRecord(this.document, master, { label: values.label });
            } else {
              master.label = String(values.label ?? '').trim() || master.label;
            }
            const descriptor = this.workspaceManifest.parents.find(parent => parent.id === projection.id);
            if (descriptor) descriptor.label = master.label;
          }
          projection.semantic_zoom_mode = values.semantic_zoom_mode;
          if (grammar.matrix) {
            projection.matrix_link_type_ref = SsvgModel.assertLinkType(values.matrix_link_type_ref);
          }
          this.render();
          this.renderViewTabs();
          this.setStatus('projection settings updated');
          return true;
        } catch (error) {
          this.diagnostics.captureError(error, 'projection_settings');
          this.setStatus(error?.message ?? 'invalid projection settings');
          return false;
        }
      },
    });
  }

  removeProjection(projectionRef) {
    const projection = this.document.projections.find(candidate => candidate.id === projectionRef);
    if (!projection) return false;

    this.persistActiveViewPlacements();
    CanonicalLinkAdapter.detachProjection(this.document, projectionRef);

    // Projection removal is presentation-state removal only. Canonical CW truth
    // remains untouched; records owned by the removed projection are discarded.
    this.document.items = this.document.items.filter(record => record.projection_ref !== projectionRef);
    this.document.boxes = this.document.boxes.filter(record => record.projection_ref !== projectionRef);
    this.document.groups = this.document.groups.filter(record => record.projection_ref !== projectionRef);
    this.document.frames = this.document.frames.filter(record => record.id !== projection.frame_ref);
    this.document.projections = this.document.projections.filter(candidate => candidate.id !== projectionRef);

    this.workspaceManifest.parents = this.workspaceManifest.parents.filter(parent => parent.id !== projectionRef);
    delete this.allView.placements?.[projectionRef];
    for (const frame of this.workspaceFrames.values()) {
      frame.instances = frame.instances.filter(instance => instance.parent_ref !== projectionRef);
    }

    this.parentSelection.delete(projectionRef);
    this.selection.clearRecords();
    this.selection.clearLink();
    this.renderViewTabs();
    this.render();
    this.setStatus('projection deleted');
    return true;
  }

  confirmDeleteProjection(projection) {
    const grammar = ProjectionRegistry.get(projection.type);
    return this.openContextMenu({
      id: 'delete-projection-confirm',
      kind: 'choices',
      title: `Delete ${grammar.label} projection?`,
      choices: [{
        id: 'delete',
        label: 'Delete projection',
        detail: 'Canonical CW data is preserved.',
      }],
      onChoose: choice => {
        if (choice.id === 'delete') this.removeProjection(projection.id);
      },
    });
  }

  semanticZoomLevelForProjection(projection) {
    const mode = projection?.semantic_zoom_mode ?? 'auto';
    if (mode === 'entity' || mode === 'property') return mode;

    // Camera zoom is geometry only. It must never change the rendered Link set,
    // hierarchy, routing authority, or canonical interpretation. Entity-level
    // aggregation is still available, but only as an explicit projection mode.
    return 'property';
  }

  entityRepresentation(entityRef, preferredProjectionRef, recordMap) {
    const candidates = [...recordMap.values()].filter(record =>
      record.entity_ref === entityRef && !record.property_ref
    );
    const preferred = candidates.find(record => record.projection_ref === preferredProjectionRef);
    if (preferred) return preferred;
    return candidates.length === 1 ? candidates[0] : null;
  }

  semanticZoomLinks(recordMap) {
    const result = [];
    const seenEntityEdges = new Set();

    for (const link of this.document.links) {
      const sourceExact = recordMap.get(link.source_ref);
      const targetExact = recordMap.get(link.target_ref);
      if (!sourceExact || !targetExact) continue;

      const sourceProjection = this.projectionFor(sourceExact);
      const targetProjection = this.projectionFor(targetExact);
      const sourceLevel = this.semanticZoomLevelForProjection(sourceProjection);
      const targetLevel = this.semanticZoomLevelForProjection(targetProjection);

      if (sourceLevel !== 'entity' || targetLevel !== 'entity') {
        result.push(link);
        continue;
      }

      const canonical = link.canonical_owner_ref && link.canonical_property_ref
        ? CanonicalLinkAdapter.canonicalLink(this.document, link.id)
        : null;
      const parentEndpoint = canonical?.property?.value?.parent_ref ?? sourceExact.entity_ref;
      const childEndpoint = canonical?.property?.value?.child_ref ?? targetExact.entity_ref;
      const sourceEntityRef = CanonicalLinkAdapter.endpointEntityRef(parentEndpoint);
      const targetEntityRef = CanonicalLinkAdapter.endpointEntityRef(childEndpoint);
      if (!sourceEntityRef || !targetEntityRef) continue;

      const key = JSON.stringify([sourceEntityRef, targetEntityRef, link.link_type ?? 'relation']);
      if (seenEntityEdges.has(key)) continue;

      const source = this.entityRepresentation(sourceEntityRef, sourceExact.projection_ref, recordMap);
      const target = this.entityRepresentation(targetEntityRef, targetExact.projection_ref, recordMap);
      if (!source || !target) {
        // If an Entity representation is not present, retaining the exact edge
        // is safer than inventing a visual endpoint.
        result.push(link);
        continue;
      }

      seenEntityEdges.add(key);
      result.push({
        ...link,
        id: `aggregate:${encodeURIComponent(key)}`,
        projection_ref: null,
        source_ref: source.id,
        target_ref: target.id,
        source_anchor: null,
        target_anchor: null,
        aggregate: true,
        aggregate_backing_link_ref: link.id,
      });
    }
    return result;
  }

  grammarFor(record) {
    const projection = this.projectionFor(record);
    return projection ? ProjectionRegistry.get(projection.type) : null;
  }

  definitionFor(record) {
    const grammar = this.grammarFor(record);
    if (!grammar) return null;
    if (record.kind === 'item') return grammar.item_types?.[record.item_type] ?? null;
    if (record.kind === 'box') return grammar.box_types?.[record.role] ?? null;
    return null;
  }

  isTopLevelSemanticParent(record) {
    return this.anchors.isTopLevelSemanticParent(record);
  }

  isBindable(record) {
    return this.anchors.isBindable(record);
  }

  anchorSides(record) {
    return this.anchors.sides(record);
  }

  anchorRule(record, side) {
    return this.anchors.rule(record, side);
  }

  operationsFor(record) {
    return this.definitionFor(record)?.operations ?? {};
  }

  addControlFor(record) {
    return this.definitionFor(record)?.add_control ?? null;
  }

  visualRecord(record) {
    return EditorGeometry.visualRecord(this.geometry, record);
  }

  toggleNodeAutoAlign(record) {
    if (record?.kind !== 'item') return false;
    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    if (!projection || !grammar?.auto_align) return false;

    const enabling = record.auto_align_enabled !== true;
    if (!enabling) {
      const items = AutoAlignGraph.projectionItems(this.document, projection);
      const parentByChild = AutoAlignGraph.parentMap(
        this.document,
        projection,
        grammar,
        items,
      );
      const parentRef = parentByChild.get(record.id);
      const parentRect = parentRef ? this.geometry.get(parentRef) : null;
      const rect = this.geometry.get(record.id);
      if (parentRef && parentRect && rect) {
        const side = AutoAlignGraph.normalizeOutputAnchor(record.output_anchor);
        const [groupX, groupY] = AutoAlignGraph.childGroupPosition(
          projection,
          parentRef,
          side,
        );
        record.auto_align_position = [
          Number(rect.x) - Number(parentRect.x) - groupX,
          Number(rect.y) - Number(parentRect.y) - groupY,
        ];
      }
    }

    const previous = record.auto_align_enabled;
    record.auto_align_enabled = enabling;
    try {
      AutoAlignLayout.layoutProjection(this.document, projection, grammar);
    } catch (error) {
      record.auto_align_enabled = previous;
      this.setStatus(error?.message ?? 'Auto Align change rejected');
      return previous === true;
    }

    this.render();
    this.setStatus(`Auto Align ${enabling ? 'ON' : 'OFF'} · ${record.label}`);
    return enabling;
  }

  computeGeometry() {
    const geometry = new Map();

    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);

      if (this.document.boxes.some(box => box.projection_ref === projection.id)) {
        for (const [ref, rect] of BoxLayout.layoutProjection(this.document, projection)) geometry.set(ref, rect);
      }

      if (grammar.auto_align) {
        const transientFreeRef = this.drag?.mode === 'auto_align_child'
          && this.drag.projection_ref === projection.id
          && this.drag.started
          ? this.drag.ref
          : null;
        for (const [ref, rect] of AutoAlignLayout.layoutProjection(
          this.document,
          projection,
          grammar,
          { transientFreeRef },
        )) geometry.set(ref, rect);
      }

      for (const item of this.document.items.filter(item => item.projection_ref === projection.id)) {
        if (!geometry.has(item.id)) geometry.set(item.id, { x: item.x, y: item.y, w: item.w, h: item.h });
      }
    }

    this.geometry = geometry;
    this.syncFloatingGraphAnchors();
    return geometry;
  }

  syncFloatingGraphAnchors() {
    // Child grouping owns topology attachment side through the child's explicit
    // output_anchor. Geometry never chooses or repairs FloatingGraph anchor state.
    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (!grammar?.graph) continue;

      const items = AutoAlignGraph.projectionItems(this.document, projection);
      for (const link of AutoAlignGraph.topologyLinks(
        this.document,
        projection,
        grammar,
      )) {
        const target = this.index().get(link.target_ref)?.record ?? null;
        if (!target) throw new Error(`FloatingGraph target does not resolve: ${link.target_ref}`);
        const sourceSide = AutoAlignGraph.normalizeOutputAnchor(target.output_anchor);
        const targetSide = oppositeAnchorSide(sourceSide);

        if (!link.canonical_owner_ref || !link.canonical_property_ref) {
          throw new Error(`FloatingGraph topology Link lacks canonical projection authority: ${link.id}`);
        }
        if (link.source_anchor === sourceSide && link.target_anchor === targetSide) continue;

        CanonicalLinkAdapter.updateProjectionState(this.document, link.id, {
          source_anchor: sourceSide,
          target_anchor: targetSide,
        });
      }
    }
  }

  projectionBounds(projectionId) {
    return EditorGeometry.projectionBounds(this.document, this.geometry, projectionId);
  }

  reorderOnlyParent(record) {
    return this.reorder.parentFor(record);
  }

  applyRefMap(refMap) {
    if (!(refMap instanceof Map) || !refMap.size) return;
    this.selection.remapRecords(refMap);

    const remapAnchorId = value => {
      if (!value) return value;
      for (const [from, to] of refMap) {
        if (value === from || value.startsWith(`${from}:`)) {
          const suffix = value.slice(from.length);
          return `${to}${suffix}`;
        }
      }
      return value;
    };

    this.hoverAnchorId = remapAnchorId(this.hoverAnchorId);
    if (this.drag?.ref) this.drag.ref = refMap.get(this.drag.ref) ?? this.drag.ref;
    if (this.reorderDrag?.ref) this.reorderDrag.ref = refMap.get(this.reorderDrag.ref) ?? this.reorderDrag.ref;
    if (this.reorderDrag?.parent_ref) this.reorderDrag.parent_ref = refMap.get(this.reorderDrag.parent_ref) ?? this.reorderDrag.parent_ref;
    if (this.anchorDrag?.source_ref) this.anchorDrag.source_ref = refMap.get(this.anchorDrag.source_ref) ?? this.anchorDrag.source_ref;
  }

  normalizePositionalRefs() {
    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      const roots = this.document.boxes.filter(box => box.projection_ref === projection.id && box.parent_ref === projection.group_ref);
      for (const root of roots) {
        if (root.role === 'matrix') {
          this.applyRefMap(SsvgModel.reindexMatrix(this.document, root.id));
        } else if (root.role === 'table') {
          this.applyRefMap(SsvgModel.reindexSingleColumnTable(this.document, root.id));
        } else if (root.role === 'timeline') {
          this.applyRefMap(SsvgModel.reindexLinearBoxes(this.document, root.id, { role: 'lane', prefix: 'r' }));
        }
      }
      void grammar;
    }
  }

  executeOperation(record, operationId) {
    const grammar = this.grammarFor(record);
    if (!grammar) return;

    if (record.kind === 'box' && record.role === 'matrix' && operationId === 'add_row') {
      const result = SemanticCommands.addMatrixRow(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.row) this.selection.replaceRecords([result.row.id]);
      this.render();
      return this.setStatus('row added');
    }

    if (record.kind === 'box' && record.role === 'matrix' && operationId === 'add_col') {
      const result = SemanticCommands.addMatrixColumn(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.column) this.selection.replaceRecords([result.column.id]);
      this.render();
      return this.setStatus('column added');
    }

    if (
      record.kind === 'box'
      && record.role === 'table'
      && (operationId === 'add_field' || operationId === 'add_col')
    ) {
      const result = SemanticCommands.addSchemaField(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.field) this.selection.replaceRecords([result.field.id]);
      this.render();
      return this.setStatus('field added');
    }

    if (record.kind === 'box' && record.role === 'timeline' && operationId === 'add_lane') {
      const result = SemanticCommands.addTimelineLane(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.lane) this.selection.replaceRecords([result.lane.id]);
      this.render();
      return this.setStatus('timeline line added');
    }

    throw new Error(`unsupported SSVG operation: ${record.kind}:${record.role ?? record.item_type}:${operationId}`);
  }

  createFromAddControl(parent, control, clientX, clientY, outputAnchor = 'right') {
    if (this.cwSource?.source_id) {
      if (parent.entity_ref && this.cwNavigation?.absRefs.includes(parent.entity_ref)) {
        return this.openCwGeneralForm(parent.entity_ref);
      }
      this.setStatus('CW creation rejected: no canonical authoring route for this node');
      return null;
    }
    const grammar = this.grammarFor(parent);
    if (!grammar) return;

    if (parent.kind === 'item' && grammar.node_groups) {
      const visual = this.visualRecord(parent);
      const [dx, dy] = sideOffset(visual, outputAnchor);
      return this.addMenu.openForSource(parent, {
        clientX,
        clientY,
        sourceSide: outputAnchor,
        world: { x: visual.x + dx, y: visual.y + dy },
      });
    }

    const types = Array.isArray(control?.add) ? control.add : [];
    if (!types.length) return;

    const create = role => {
      if (parent.kind === 'box' && parent.role === 'lane') {
        const child = SemanticCommands.addTimelineItem(this.document, grammar, parent, role);
        this.selection.replaceRecords([child.id]);
        this.render();
        return this.setStatus(`added ${role}`);
      }
      return null;
    };

    if (types.length === 1) return create(types[0]);

    this.showPalette(
      clientX,
      clientY,
      control.title ?? 'Add',
      types.map(type => ({ id: type, label: type })),
      choice => create(choice.id),
    );
  }

  ancestorByRole(record, role) {
    let current = record;
    const map = this.index();
    while (current?.parent_ref) {
      const parent = map.get(current.parent_ref)?.record ?? null;
      if (!parent) return null;
      if (parent.kind === 'box' && parent.role === role) return parent;
      current = parent;
    }
    return null;
  }

  bindingRoot(record) {
    const projection = this.projectionFor(record);
    if (!projection) return null;
    let current = record;
    const map = this.index();
    while (current?.parent_ref && current.parent_ref !== projection.group_ref) {
      current = map.get(current.parent_ref)?.record ?? null;
    }
    return current?.parent_ref === projection.group_ref ? current : null;
  }

  matrixAxisRecord(record) {
    if (record?.kind !== 'box' || !['row', 'column'].includes(record.role)) return null;
    return this.ancestorByRole(record, 'matrix') ? record : null;
  }

  matrixLinkTypeForRecord(record) {
    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    return projection?.matrix_link_type_ref ?? grammar?.matrix?.default_link_type ?? 'relation';
  }

  bindingMode(source, target, sourceRule, targetRule, targetKind = null) {
    const sameProjection = source.projection_ref === target.projection_ref;
    const sourceLinkType = sourceRule?.link_type ?? null;
    const acceptedLinkTypes = Array.isArray(targetRule?.accept_link_types)
      ? targetRule.accept_link_types
      : null;

    if (
      acceptedLinkTypes
      && sourceLinkType
      && !acceptedLinkTypes.includes(sourceLinkType)
    ) {
      return null;
    }

    if (sourceRule?.required_target_kind && sourceRule.required_target_kind !== targetKind) {
      return null;
    }

    if (targetKind === 'state_value') {
      const grammar = this.grammarFor(source);
      if (
        grammar?.graph
        && SemanticCommands.isStateNode(grammar, source)
        && sourceRule?.link === true
        && sourceLinkType === SemanticCommands.stateLinkType(grammar)
      ) {
        return 'state_value_bind';
      }
      return null;
    }

    if (targetKind === 'schema_property') {
      if (
        sourceRule?.link === true
        && targetRule?.link === true
        && sourceLinkType === 'relation'
        && targetRule.link_type === 'relation'
      ) {
        return 'link';
      }
      return null;
    }

    if (sameProjection && sourceRule?.link === true && targetRule?.link === true) {
      const grammar = this.grammarFor(source);
      if (
        grammar?.graph
        && (
          SemanticCommands.isStateNode(grammar, source)
          || SemanticCommands.isStateNode(grammar, target)
        )
      ) {
        return null;
      }
      if (sourceLinkType && targetRule.link_type && sourceLinkType !== targetRule.link_type) {
        return null;
      }
      return 'link';
    }

    if (sourceRule?.bind === true && targetRule?.bind === true && this.isBindable(source) && this.isBindable(target)) {
      const sourceRoot = this.bindingRoot(source);
      const targetRoot = this.bindingRoot(target);
      if (sourceRoot && targetRoot && sourceRoot.id !== targetRoot.id) {
        const sourceAxis = this.matrixAxisRecord(source);
        const targetAxis = this.matrixAxisRecord(target);
        if (Boolean(sourceAxis) !== Boolean(targetAxis)) return 'matrix_axis_bind';
        return 'cross_parent';
      }
    }

    return null;
  }

  isValidCandidate(source, target, sourceRule, targetRule, targetKind = null) {
    if (!source || !target || source.id === target.id) return false;
    const mode = this.bindingMode(source, target, sourceRule, targetRule, targetKind);
    if (!mode) return false;

    if (sourceRule?.target_role && target.role !== sourceRule.target_role) {
      return false;
    }

    if (Array.isArray(sourceRule?.target_roles) && !sourceRule.target_roles.includes(target.role)) {
      return false;
    }

    if (sourceRule?.disallow_same_parent === true && source.parent_ref && source.parent_ref === target.parent_ref) {
      return false;
    }

    if (sourceRule?.disallow_same_ancestor_role) {
      const sourceAncestor = this.ancestorByRole(source, sourceRule.disallow_same_ancestor_role);
      const targetAncestor = this.ancestorByRole(target, sourceRule.disallow_same_ancestor_role);
      if (sourceAncestor && targetAncestor && sourceAncestor.id === targetAncestor.id) return false;
    }

    if (mode === 'link') {
      const grammar = this.grammarFor(source);
      if (grammar?.graph && !SemanticCommands.canConnectGraphNodes(this.document, grammar, source, target)) {
        return false;
      }
    } else if (mode === 'state_value_bind') {
      const grammar = this.grammarFor(source);
      if (!grammar?.graph || !SemanticCommands.canConnectStateNode(this.document, grammar, source, target)) {
        return false;
      }
    }

    return true;
  }

  schemaSemanticTargetCandidates(source, sourceRule, record, visual) {
    if (
      !source
      || record?.kind !== 'box'
      || record.role !== 'field'
      || !record.entity_ref
      || !record.property_ref
    ) {
      return [];
    }

    const metadata = record.data?.semantic_targets ?? {};
    const definitions = [
      {
        key: 'row',
        local_x: -visual.w * 0.29,
        rule: {
          link: true,
          link_type: 'relation',
          accept_link_types: ['relation'],
        },
      },
      {
        key: 'value',
        local_x: visual.w * 0.36,
        rule: {
          link: true,
          link_type: 'state_bind',
          accept_link_types: ['state_bind'],
        },
      },
    ];

    const result = [];
    for (const definition of definitions) {
      const semantic = metadata[definition.key];
      if (!semantic?.target_kind) continue;
      const targetRule = {
        ...definition.rule,
        target_kind: semantic.target_kind,
        semantic_class: semantic.semantic_class,
      };
      const targetKind = semantic.target_kind;
      const mode = this.bindingMode(source, record, sourceRule, targetRule, targetKind);
      if (!mode || !this.isValidCandidate(source, record, sourceRule, targetRule, targetKind)) continue;

      const worldX = visual.x + definition.local_x;
      const worldY = visual.y;
      const client = this.worldToClient(worldX, worldY);
      result.push({
        id: `${record.id}:semantic:${targetKind}`,
        record_ref: record.id,
        side: null,
        mode,
        target_kind: targetKind,
        semantic_class: semantic.semantic_class ?? null,
        world_x: worldX,
        world_y: worldY,
        x: client.x,
        y: client.y,
      });
    }
    return result;
  }

  anchorCandidates(options = {}) {
    return this.targeting.anchorCandidates(options);
  }

  acquireAnchor(clientX, clientY, options = {}) {
    return this.targeting.acquireAnchor(clientX, clientY, options);
  }

  addFromAnchor(record, side, clientX, clientY) {
    if (this.cwSource?.source_id) {
      if (record.entity_ref && this.cwNavigation?.absRefs.includes(record.entity_ref)) {
        return this.openCwGeneralForm(record.entity_ref);
      }
      this.setStatus('CW anchor Add requires a canonical ABS parent');
      return null;
    }
    const rule = this.anchorRule(record, side);
    const types = Array.isArray(rule?.add) ? rule.add : [];
    if (!types.length) return;
    this.createFromAddControl(record, { add: types, title: 'Add' }, clientX, clientY, side);
  }

  cardinalityFieldValue(value) {
    return value == null || value === 'many' ? 'many' : String(value);
  }

  parseCardinalityField(value) {
    const normalized = String(value ?? '').trim().toLowerCase();
    if (!normalized || normalized === 'many' || normalized === '*') return 'many';
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`invalid cardinality: ${value}`);
    return parsed;
  }

  nodeDataValue(record, path) {
    return this.forms.valueAt(record, path);
  }

  setNodeDataValue(record, path, value) {
    return this.forms.setValueAt(record, path, value);
  }

  editorFieldValue(record, field) {
    return this.forms.fieldValue(record, field);
  }

  decodeEditorField(field, rawValue) {
    return this.forms.decodeField(field, rawValue);
  }

  openNodeEditor(record) {
    const grammar = this.grammarFor(record);
    const definition = grammar?.item_types?.[record.item_type] ?? {};
    const profile = SemanticCommands.graphProfile(grammar, record);
    const behaviorFields = (definition.editor_fields ?? []).map(field => ({
      ...field,
      value: this.editorFieldValue(record, field),
    }));
    const projection = this.projectionFor(record);
    const projectionEditor = projection
      ? ProjectionRegistry.capability(projection.type, 'editor')
      : null;
    const portSettings = projectionEditor?.nodePortSettings?.(this, record) ?? null;
    const portFields = portSettings ? [
      {
        id: 'port_orientation_mode',
        label: 'Port orientation',
        type: 'select',
        value: portSettings.orientation_mode,
        options: [
          { value: 'automatic', label: 'Automatic' },
          { value: 'fixed', label: 'Fixed' },
        ],
      },
      {
        id: 'port_angle_deg',
        label: 'Output center angle',
        type: 'number',
        value: portSettings.angle_deg,
        step: 1,
        enabledWhen: values => values.port_orientation_mode === 'fixed',
      },
    ] : [];

    const decisionBranches = record.item_type === 'decision'
      ? this.document.links
          .filter(link =>
            link.projection_ref === record.projection_ref
            && link.link_type === 'flow'
            && link.source_ref === record.id
          )
          .sort((a, b) =>
            Number(a.order ?? 0) - Number(b.order ?? 0)
            || String(a.id).localeCompare(String(b.id))
          )
          .map((link, index) => {
            const canonical = CanonicalLinkAdapter.canonicalLink(this.document, link.id);
            const properties = canonical?.property?.value?.properties ?? {};
            const condition = properties.condition ?? null;
            const target = this.index().get(link.target_ref)?.record ?? null;
            return {
              index,
              link,
              branch_name: properties.branch_name ?? `branch_${index + 1}`,
              condition,
              target_label: target?.label ?? link.target_ref,
            };
          })
      : [];

    const decisionBranchFields = decisionBranches.flatMap(branch => {
      const prefix = `branch_${branch.index}`;
      const isDefault = branch.condition?.default === true;
      const predicate = !branch.condition || isDefault
        ? ''
        : JSON.stringify(branch.condition, null, 2);
      return [
        {
          id: `${prefix}_target`,
          label: 'Target',
          type: 'text',
          value: branch.target_label,
          disabled: true,
        },
        {
          id: `${prefix}_name`,
          label: 'Branch name',
          type: 'text',
          value: branch.branch_name,
        },
        {
          id: `${prefix}_predicate`,
          label: 'Predicate AST (JSON)',
          type: 'textarea',
          value: predicate,
          rows: 6,
          enabledWhen: values => values[`${prefix}_default`] !== true,
        },
        {
          id: `${prefix}_default`,
          label: 'ELSE / default',
          type: 'checkbox',
          value: isDefault,
        },
      ];
    });

    return this.openContextMenu({
      id: 'node-data',
      kind: 'form',
      title: `Node data · ${record.item_type}`,
      data: {
        record_ref: record.id,
        projection_ref: record.projection_ref,
      },
      fields: [
        { id: 'label', label: 'Label', type: 'text', value: record.label ?? '' },
        { id: 'text', label: 'Text', type: 'textarea', value: record.data?.text ?? '', rows: 4 },
        {
          id: 'item_type',
          label: 'Type',
          type: 'select',
          value: record.item_type,
          options: Object.keys(grammar?.item_types ?? {}).map(type => ({ value: type, label: type })),
        },
        { id: 'min_inputs', label: 'Min inputs', type: 'text', value: this.cardinalityFieldValue(profile.flow.min_inputs ?? 0) },
        { id: 'max_inputs', label: 'Max inputs', type: 'text', value: this.cardinalityFieldValue(profile.flow.max_inputs ?? 'many') },
        { id: 'min_outputs', label: 'Min outputs', type: 'text', value: this.cardinalityFieldValue(profile.flow.min_outputs ?? 0) },
        { id: 'max_outputs', label: 'Max outputs', type: 'text', value: this.cardinalityFieldValue(profile.flow.max_outputs ?? 'many') },
        ...behaviorFields,
        ...portFields,
        ...decisionBranchFields,
      ],
      submitLabel: 'Save',
      onSubmit: values => {
        try {
          const nextType = values.item_type;
          const nextDefinition = grammar?.item_types?.[nextType];
          if (!nextDefinition) throw new Error(`unknown node type: ${nextType}`);

          const typeChanged = nextType !== record.item_type;
          if (typeChanged) {
            const defaults = structuredClone(nextDefinition.defaults?.data ?? {});
            record.data = {
              ...defaults,
              text: values.text,
              behavior: nextDefinition.behavior ?? defaults.behavior ?? 'general',
            };
          } else {
            record.data = {
              ...(record.data ?? {}),
              text: values.text,
              behavior: nextDefinition.behavior ?? record.data?.behavior ?? 'general',
            };
          }

          record.item_type = nextType;
          record.label = values.label;
          projectionEditor?.setNodePortSettings?.(this, record, values);
          record.data.flow = {
            min_inputs: this.parseCardinalityField(values.min_inputs),
            max_inputs: this.parseCardinalityField(values.max_inputs),
            min_outputs: this.parseCardinalityField(values.min_outputs),
            max_outputs: this.parseCardinalityField(values.max_outputs),
          };

          if (!typeChanged) {
            for (const field of definition.editor_fields ?? []) {
              this.setNodeDataValue(record, field.id, this.decodeEditorField(field, values[field.id]));
            }

            if (record.item_type === 'decision') {
              const defaultCount = decisionBranches.filter(branch =>
                values[`branch_${branch.index}_default`] === true
              ).length;
              if (defaultCount > 1) throw new Error('Decision may have only one ELSE / default branch');

              for (const branch of decisionBranches) {
                const prefix = `branch_${branch.index}`;
                const isDefault = values[`${prefix}_default`] === true;
                let condition = null;
                if (!isDefault) {
                  const source = String(values[`${prefix}_predicate`] ?? '').trim();
                  if (!source) throw new Error(`Decision branch ${branch.index + 1} requires a predicate or ELSE`);
                  condition = JSON.parse(source);
                }
                SemanticCommands.setDecisionBranch(
                  this.document,
                  record,
                  branch.link.id,
                  {
                    name: values[`${prefix}_name`],
                    condition,
                    is_default: isDefault,
                  },
                );
              }
            }
          }

          this.render();
          this.setStatus(typeChanged ? 'node type changed · reopen to edit type-specific properties' : 'node data updated');
          return true;
        } catch (error) {
          this.diagnostics.captureError(error, 'node_editor');
          this.setStatus(error?.message ?? 'invalid node data');
          return false;
        }
      },
    });
  }

  runFlowSource(record) {
    const projection = this.projectionFor(record);
    const runtime = projection
      ? ProjectionRegistry.capability(projection.type, 'runtime')
      : null;
    return runtime?.runSource?.(this, record) ?? null;
  }

  editSelected() {
    const record = this.selectedElement();
    if (!record || !['item', 'box'].includes(record.kind)) return this.setStatus('select one editable element first');

    const grammar = this.grammarFor(record);
    if (record.kind === 'item' && grammar?.graph) {
      this.openNodeEditor(record);
      return;
    }

    if (
      record.kind === 'box'
      && ['event', 'milestone'].includes(record.role)
      && record.entity_ref
    ) {
      const entity = SemanticCommands.timelineEntity(this.document, record.entity_ref);
      const placement = SemanticCommands.timelinePlacement(record);
      if (!entity || !placement) return this.setStatus('Timeline Entity placement does not resolve');

      this.openContextMenu({
        id: 'timeline-entity-placement',
        kind: 'form',
        title: record.role === 'event' ? 'Timeline Entity' : 'Timeline milestone representation',
        data: {
          record_ref: record.id,
          entity_ref: record.entity_ref,
          line_ref: placement.line_ref,
        },
        fields: [
          {
            id: 'label',
            label: 'Entity name',
            type: 'text',
            value: entity.name,
          },
          {
            id: 'position',
            label: 'Position',
            type: 'number',
            value: placement.position,
            step: 'any',
          },
          {
            id: 'length',
            label: 'Length',
            type: 'number',
            value: placement.length,
            min: 0,
            step: 'any',
          },
        ],
        submitLabel: 'Save',
        onSubmit: values => {
          try {
            SemanticCommands.renameTimelineRecord(this.document, record, values);
            this.render();
            this.setStatus('Timeline Entity placement updated');
            return true;
          } catch (error) {
            this.diagnostics.captureError(error, 'timeline_editor');
            this.setStatus(error?.message ?? 'invalid Timeline Entity placement');
            return false;
          }
        },
      });
      return;
    }

    if (record.kind === 'box' && record.role === 'field' && record.entity_ref && record.property_ref) {
      this.openContextMenu({
        id: 'schema-field',
        kind: 'form',
        title: 'Schema field',
        data: {
          record_ref: record.id,
          entity_ref: record.entity_ref,
          property_ref: record.property_ref,
        },
        fields: [
          { id: 'label', label: 'Name', type: 'text', value: record.property_ref ?? record.label ?? '' },
          {
            id: 'type_ref',
            label: 'Type',
            type: 'text',
            value: SemanticCommands.schemaPropertyType(
              SemanticCommands.schemaProperty(this.document, record.entity_ref, record.property_ref),
            ),
          },
          {
            id: 'runtime_value',
            label: 'VALUE',
            type: 'text',
            value: (() => {
              const current = SemanticCommands.schemaRuntimeValue(this.document, record);
              if (current === undefined) return '';
              return typeof current === 'string' ? current : JSON.stringify(current);
            })(),
          },
        ],
        submitLabel: 'Save',
        onSubmit: values => {
          try {
            SemanticCommands.renameSchemaRecord(this.document, record, values.label);
            SemanticCommands.setSchemaPropertyType(this.document, record, values.type_ref);
            const rawValue = String(values.runtime_value ?? '');
            if (!rawValue.trim()) {
              SemanticCommands.clearSchemaRuntimeValue(this.document, record);
            } else {
              const typeRef = String(values.type_ref ?? '').trim().toLowerCase();
              let decoded = rawValue;
              if (['number', 'float', 'double', 'integer', 'int'].includes(typeRef)) {
                decoded = Number(rawValue);
                if (!Number.isFinite(decoded)) throw new Error('Schema VALUE must be numeric for this TYPE');
              } else if (['boolean', 'bool'].includes(typeRef)) {
                const normalized = rawValue.trim().toLowerCase();
                if (['true', '1', 'yes', 'on'].includes(normalized)) decoded = true;
                else if (['false', '0', 'no', 'off'].includes(normalized)) decoded = false;
                else throw new Error('Schema VALUE must be true/false for this TYPE');
              } else if (['json', 'object', 'array'].includes(typeRef)) {
                decoded = JSON.parse(rawValue);
              }
              SemanticCommands.setSchemaRuntimeValue(this.document, record, decoded);
            }
            this.render();
            this.setStatus('Schema Property updated');
            return true;
          } catch (error) {
            this.diagnostics.captureError(error, 'schema_editor');
            this.setStatus(error?.message ?? 'invalid Schema Property');
            return false;
          }
        },
      });
      return;
    }

    this.openContextMenu({
      id: 'element-label',
      kind: 'form',
      title: 'Element',
      data: { record_ref: record.id, kind: record.kind },
      fields: [
        { id: 'label', label: 'Label', type: 'text', value: record.label ?? '' },
      ],
      submitLabel: 'Save',
      onSubmit: values => {
        if (this.cwSource?.source_id) {
          if (!record.entity_ref || record.property_ref) {
            this.setStatus('CW rename requires an Entity representation');
            return false;
          }
          try {
            const { model } = renameGeneral(this.document.cw, record.entity_ref, values.label);
            this.importCanonicalCw(model, { ...this.cwSource,
              focus_ref: this.cwFocus?.ref, focus_page: this.cwFocus?.page ?? 0 });
            this.setStatus(`Renamed canonical Entity · ${record.entity_ref}`);
            return true;
          } catch (error) {
            this.setStatus(`CW rename rejected: ${error.message}`);
            return false;
          }
        }
        record.label = values.label;
        this.render();
        this.setStatus('element updated');
        return true;
      },
    });
  }

  duplicateSelected() {
    const record = this.selectedElement();
    if (record?.kind !== 'item') return this.setStatus('Duplicate currently applies to ITEM trees');
    if (this.cwSource?.source_id) {
      if (!record.entity_ref) {
        this.setStatus('CW Duplicate rejected: selected view has no canonical Entity');
        return;
      }
      try {
        const { model, entity_ref } = duplicateLeafGeneral(this.document.cw, record.entity_ref);
        this.importCanonicalCw(model, { ...this.cwSource,
          focus_ref: this.cwFocus?.ref, focus_page: this.cwFocus?.page ?? 0 });
        this.setStatus(`Duplicated canonical General · ${entity_ref}`);
      } catch (error) {
        this.setStatus(`CW Duplicate rejected: ${error.message}`);
      }
      return;
    }
    const result = SsvgModel.duplicateItemTree(this.document, record.id);
    if (result.root) this.selection.replaceRecords([result.root.id]);
    this.render();
  }

  deleteSelected() {
    if (this.cwSource?.source_id && !this.selectedLinkRef) {
      const records = [...this.selected].map(ref => this.index().get(ref)?.record ?? null);
      if (records.length !== 1 || records[0]?.kind !== 'item' || !records[0].entity_ref) {
        this.setStatus('CW Delete requires exactly one canonical Entity');
        return;
      }
      try {
        const { model, parent_ref } = deleteLeafGeneral(this.document.cw, records[0].entity_ref);
        this.importCanonicalCw(model, { ...this.cwSource,
          focus_ref: this.cwFocus?.ref ?? parent_ref, focus_page: this.cwFocus?.page ?? 0 });
        this.setStatus(`Deleted canonical General · ${records[0].entity_ref}`);
      } catch (error) {
        this.setStatus(`CW Delete rejected: ${error.message}`);
      }
      return;
    }
    if (this.selectedLinkRef) {
      if (this.cwSource?.source_id) {
        this.setStatus('CW Link deletion requires canonical reference preflight');
        return;
      }
      CanonicalLinkAdapter.remove(this.document, this.selectedLinkRef);
      this.selection.clearLink();
      this.render();
      return;
    }

    const masters = [...this.selected]
      .map(ref => this.index().get(ref)?.record ?? null)
      .filter(record => record && this.isMasterNode(record));
    if (masters.length) {
      const projection = this.projectionFor(masters[0]);
      if (projection) this.confirmDeleteProjection(projection);
      return;
    }

    for (const ref of [...this.selected]) {
      const record = this.index().get(ref)?.record ?? null;
      if (record?.kind === 'box' && record.role === 'field' && record.entity_ref && record.property_ref) {
        const result = SemanticCommands.removeSchemaField(this.document, ref);
        this.applyRefMap(result.refMap);
        continue;
      }
      if (
        record?.kind === 'box'
        && ['event', 'milestone'].includes(record.role)
        && record.entity_ref
        && record.property_ref
      ) {
        SemanticCommands.removeTimelineItem(this.document, ref);
        continue;
      }

      const refs = [ref, ...SsvgModel.descendants(this.document, ref)];
      CanonicalLinkAdapter.removeIncident(this.document, refs);
      SsvgModel.remove(this.document, ref);
    }
    this.selection.clearRecords();
    this.hoverAnchorId = null;
    this.normalizePositionalRefs();
    this.render();
  }

  graphLinkGrammar(link) {
    if (!link?.projection_ref) return null;
    const projection = this.document.projections.find(candidate => candidate.id === link.projection_ref);
    if (!projection) return null;
    const grammar = ProjectionRegistry.get(projection.type);
    if (!grammar?.graph) return null;
    // Imported CW parent links use the same primary topology authority as
    // AutoAlignGraph instead of an unrelated render-only link decision.
    const source = this.document.items.find(item => item.id === link.source_ref);
    const primaryType = source?.primary_link_type_ref
      ?? projection.primary_link_type_ref
      ?? grammar.graph.topology_link_type;
    if (link.link_type !== primaryType) return null;
    return { projection, grammar };
  }

  linkEndpointCandidates(drag) {
    return this.targeting.linkEndpointCandidates(drag);
  }

  acquireLinkEndpoint(clientX, clientY, drag) {
    return this.targeting.acquireLinkEndpoint(clientX, clientY, drag);
  }

  beginLinkEndpointDrag(link, endpoint, event) {
    if (this.cwSource?.source_id) {
      this.setStatus('CW Link rewiring requires pinned Link Ruleset validation');
      return;
    }
    const context = this.graphLinkGrammar(link);
    if (!context || !['source', 'target'].includes(endpoint)) return;

    event.preventDefault();
    event.stopPropagation();
    this.closePalette();
    this.selection.clearRecords();
    this.selection.selectLink(link.id);

    const point = this.clientToWorld(event.clientX, event.clientY);
    this.linkEndpointDrag = {
      link_ref: link.id,
      endpoint,
      gesture: DragGesture.beginPointer({
        ref: link.id,
        kind: 'link_endpoint',
        event,
        world: point,
        context: { endpoint },
        captureTarget: this.canvas,
      }),
      client_x: event.clientX,
      client_y: event.clientY,
      pointer: point,
      started: false,
      target: null,
    };
    this.render();
  }

  updateLinkEndpointDrag(event) {
    const drag = this.linkEndpointDrag;
    if (!drag) return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    const move = DragGesture.movementPointer(drag.gesture, event, { world: point });
    if (!move) return;
    drag.started = drag.gesture.started;
    drag.client_x = event.clientX;
    drag.client_y = event.clientY;
    drag.pointer = point;

    const acquired = this.acquireLinkEndpoint(event.clientX, event.clientY, drag);
    drag.target = acquired?.candidate ?? null;
    this.hoverAnchorId = drag.target?.id ?? null;
    this.render();
  }

  finishLinkEndpointDrag() {
    const drag = this.linkEndpointDrag;
    if (!drag) return;

    const link = this.document.links.find(candidate => candidate.id === drag.link_ref);
    const context = this.graphLinkGrammar(link);
    if (drag.started && drag.target && link && context) {
      const patch = drag.endpoint === 'source'
        ? {
            source_ref: drag.target.record_ref,
            source_anchor: drag.target.side,
            output_anchor: drag.target.side,
          }
        : {
            target_ref: drag.target.record_ref,
            target_anchor: drag.target.side,
            output_anchor: AutoAlignGraph.normalizeOutputAnchor(link.source_anchor),
          };

      try {
        SemanticCommands.rewireGraphLink(
          this.document,
          context.grammar,
          link.id,
          patch,
        );
        this.setStatus(`${link.link_type} link rewired`);
      } catch (error) {
        this.diagnostics.captureError(error, 'link_rewire');
        this.setStatus(error?.message ?? 'link rewire rejected');
      }
    }

    this.linkEndpointDrag = null;
    this.hoverAnchorId = null;
    this.render();
  }

  beginAnchorDrag(record, side, event) {
    const rule = this.anchorRule(record, side);
    if (!(rule?.link === true || rule?.bind === true)) return;
    event.stopPropagation();

    this.selection.clearLink();
    const point = this.clientToWorld(event.clientX, event.clientY);
    this.anchorDrag = {
      source_ref: record.id,
      source_side: side,
      gesture: DragGesture.beginPointer({
        ref: record.id,
        kind: 'anchor',
        event,
        world: point,
        context: { side },
        captureTarget: this.canvas,
      }),
      client_x: event.clientX,
      client_y: event.clientY,
      started: false,
      pointer: point,
      target: null,
    };
  }

  updateAnchorDrag(event) {
    const drag = this.anchorDrag;
    if (!drag) return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    const wasStarted = drag.started;
    const move = DragGesture.movementPointer(drag.gesture, event, { world: point });
    if (!move) return;
    drag.started = drag.gesture.started;
    if (!wasStarted && drag.started) {
      this.closePalette();
      this.selection.replaceRecords([drag.source_ref]);
    }

    drag.client_x = event.clientX;
    drag.client_y = event.clientY;
    drag.pointer = point;

    const source = this.index().get(drag.source_ref)?.record;
    const rule = source ? this.anchorRule(source, drag.source_side) : null;
    const acquired = this.acquireAnchor(event.clientX, event.clientY, {
      sourceRef: drag.source_ref,
      sourceRule: rule,
      targeting: rule?.targeting,
    });
    drag.target = acquired?.candidate ?? null;
    this.hoverAnchorId = drag.target?.id ?? null;
    this.render();
  }

  createGraphNodeAt(source, childType, x, y, outputAnchor = 'right') {
    if (this.cwSource?.source_id) {
      this.setStatus('CW creation requires canonical Entity authoring; graph-only seed rejected');
      return null;
    }
    const grammar = this.grammarFor(source);
    if (!grammar?.graph) return null;

    const child = SemanticCommands.addGraphChild(
      this.document,
      grammar,
      source,
      childType,
      outputAnchor,
      { x, y },
    );
    this.selection.replaceRecords([child.id]);
    return child;
  }

  createCrossParentLink(source, target, linkType) {
    if (this.cwSource?.source_id) {
      this.setStatus('CW Link creation requires a resolved pinned Link Ruleset; no generic fallback');
      return null;
    }
    SsvgModel.assertLinkType(linkType);
    if (linkType === 'parent') {
      throw new Error('parent topology is projection-local and cannot cross Parent boundaries');
    }
    const duplicate = this.document.links.find(link =>
      link.projection_ref == null
      && link.source_ref === source.id
      && link.target_ref === target.id
      && link.link_type === linkType
    );
    if (duplicate) {
      this.setStatus(`cross-parent ${linkType} link already exists`);
      this.render();
      return duplicate;
    }

    const link = CanonicalLinkAdapter.create(this.document, {
      projection_ref: null,
      source_record: source,
      target_record: target,
      link_type: linkType,
    });
    this.setStatus(`cross-parent ${linkType} link created`);
    this.render();
    return link;
  }

  chooseCrossParentLinkType(source, target, clientX, clientY) {
    if (this.cwSource?.source_id) {
      this.setStatus('CW Link authoring requires pinned Ruleset-compatible endpoint selection');
      return null;
    }
    const labels = {
      dependency: 'Dependency',
      ownership: 'Ownership',
      authority: 'Authority',
      containment: 'Containment',
      architecture_parent: 'Architecture parent',
      relation: 'Relation',
      reference: 'Reference',
      flow: 'Flow',
    };
    this.showPalette(
      clientX,
      clientY,
      'Link type',
      SsvgModel.CROSS_PARENT_LINK_TYPES.map(id => ({ id, label: labels[id] ?? id })),
      choice => this.createCrossParentLink(source, target, choice.id),
    );
  }

  createNodeCandidateFromAnchor(source, candidate, bindPoint, context) {
    if (this.cwSource?.source_id) {
      // A CW Entity can only be created through canonical authoring. Legacy
      // graph seed/Link defaults must not create an unexportable SSVG item.
      if (candidate.relation === 'parent'
          && source.entity_ref
          && this.cwNavigation?.absRefs.includes(source.entity_ref)) {
        return this.openCwGeneralForm(source.entity_ref);
      }
      this.setStatus('CW creation rejected: no registry-validated authoring route for this candidate');
      return null;
    }
    const grammar = this.grammarFor(source);
    const definition = grammar?.item_types?.[candidate.type];
    if (!grammar || !definition) return null;

    const projection = this.projectionFor(source);
    if (!projection) return null;

    const point = context.world ?? this.visualRecord(source);
    const defaults = structuredClone(definition.defaults ?? {});
    let child = null;
    let link = null;

    if (candidate.relation === grammar.graph?.topology_link_type) {
      child = SemanticCommands.addGraphChild(
        this.document,
        grammar,
        source,
        candidate.type,
        context.sourceSide ?? 'right',
        { x: point.x, y: point.y },
      );
    } else {
      child = SsvgModel.addItem(this.document, {
        ...defaults,
        projection_ref: projection.id,
        parent_ref: projection.group_ref,
        item_type: candidate.type,
        label: defaults.label ?? candidate.type,
        anchors: definition.anchors,
        output_anchor: context.sourceSide ?? 'right',
        auto_align_enabled: true,
        x: Number(point.x ?? 0),
        y: Number(point.y ?? 0),
        data: structuredClone(defaults.data ?? { behavior: definition.behavior ?? 'general' }),
      });

      if (candidate.relation === 'parent') {
        link = CanonicalLinkAdapter.create(this.document, {
          projection_ref: projection.id,
          source_record: source,
          target_record: child,
          link_type: 'parent',
          source_anchor: context.sourceSide ?? 'right',
        });
      } else if (candidate.relation === 'state_bind') {
        const stateSource = candidate.direction === 'incoming' ? child : source;
        const flowTarget = candidate.direction === 'incoming' ? source : child;
        NodeFlowCompatibility.assertPair(grammar, stateSource, flowTarget, 'state_bind');
        link = CanonicalLinkAdapter.create(this.document, {
          projection_ref: projection.id,
          source_record: stateSource,
          target_record: flowTarget,
          link_type: 'state_bind',
          source_anchor: context.sourceSide ?? 'right',
        });
        CanonicalLinkAdapter.updateCanonicalProperties(this.document, link.id, {
          bind_point_ref: bindPoint?.id ?? null,
          bind_point_kind: bindPoint?.target_kind ?? null,
        });
      }
    }

    if (!child) return null;
    this.selection.replaceRecords([child.id]);
    this.setStatus(`added ${candidate.label ?? candidate.type}`);
    this.render();
    return { child, link };
  }

  finishAnchorDrag() {
    const drag = this.anchorDrag;
    if (!drag) return;

    if (!drag.started) {
      this.anchorDrag = null;
      return;
    }

    const source = this.index().get(drag.source_ref)?.record;
    const rule = source ? this.anchorRule(source, drag.source_side) : null;

    if (this.cwSource?.source_id) {
      // All CW Link creation (including graph/state/matrix drag paths) requires
      // registry-validated semantics. Do not materialize generic RULESET_LINK.
      if (!drag.target && source?.entity_ref
          && this.cwNavigation?.absRefs.includes(source.entity_ref)) {
        this.openCwGeneralForm(source.entity_ref);
      } else {
        this.setStatus('CW anchor Link rejected: exact Link Ruleset is not resolved');
      }
      this.anchorDrag = null;
      this.hoverAnchorId = null;
      this.render();
      return;
    }

    if (drag.target && source && rule) {
      const target = this.index().get(drag.target.record_ref)?.record;
      if (target && drag.target.mode === 'link') {
        const grammar = this.grammarFor(source);
        if (grammar?.graph) {
          const link = SemanticCommands.connectGraphNodes(
            this.document,
            grammar,
            source,
            target,
            drag.source_side,
            drag.target.side,
          );
          if (link) {
            this.selection.replaceRecords([target.id]);
            this.setStatus(`${grammar.graph.topology_link_type} link created`);
          }
        } else {
          CanonicalLinkAdapter.create(this.document, {
            projection_ref: source.projection_ref === target.projection_ref
              ? source.projection_ref
              : null,
            source_record: source,
            target_record: target,
            link_type: rule.link_type ?? 'relation',
          });
          this.setStatus('link created');
        }
      } else if (target && drag.target.mode === 'state_value_bind') {
        const grammar = this.grammarFor(source);
        const link = grammar?.graph
          ? SemanticCommands.connectStateNode(
              this.document,
              grammar,
              source,
              target,
              drag.source_side,
              null,
            )
          : null;
        if (link) {
          this.selection.replaceRecords([source.id]);
          this.setStatus('StateBind created');
        }
      } else if (target && drag.target.mode === 'matrix_axis_bind') {
        const sourceAxis = this.matrixAxisRecord(source);
        const targetAxis = this.matrixAxisRecord(target);
        const axis = sourceAxis ?? targetAxis;
        const endpointRecord = sourceAxis ? target : source;
        try {
          SemanticCommands.bindMatrixAxis(this.document, axis, endpointRecord);
          this.selection.replaceRecords([axis.id]);
          this.setStatus(`Matrix ${axis.role} bound to canonical endpoint`);
        } catch (error) {
          this.diagnostics.captureError(error, 'matrix_axis_binding');
          this.setStatus(error?.message ?? 'Matrix axis binding rejected');
        }
      } else if (target && drag.target.mode === 'cross_parent') {
        this.chooseCrossParentLinkType(source, target, drag.client_x, drag.client_y);
      }
    } else if (source && rule) {
      this.addMenu.openForSource(source, {
        clientX: drag.client_x,
        clientY: drag.client_y,
        world: drag.pointer,
        sourceSide: drag.source_side,
      });
    }

    this.anchorDrag = null;
    this.hoverAnchorId = null;
    this.render();
  }

  updatePassiveAnchorHover(event) {
    if (this.drag || this.reorderDrag || this.panDrag || this.anchorDrag) return;
    const acquired = this.acquireAnchor(event.clientX, event.clientY);
    const next = acquired?.candidate?.id ?? null;
    if (next === this.hoverAnchorId) return;
    this.hoverAnchorId = next;
    this.render();
  }

  updateAutoAlignChildDrag(event) {
    const drag = this.drag;
    if (!drag || drag.mode !== 'auto_align_child') return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    const wasStarted = drag.started;
    const move = DragGesture.movementPointer(drag.gesture, event, { world: point });
    if (!move) return;
    drag.started = drag.gesture.started;
    if (!wasStarted && drag.started) {
      this.closePalette();
      this.selection.replaceRecords([drag.ref]);
    }

    const projection = this.document.projections.find(candidate => candidate.id === drag.projection_ref);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    if (!projection || !grammar) return;
    const draggedCenter = {
      x: point.x - Number(drag.offset?.x ?? 0),
      y: point.y - Number(drag.offset?.y ?? 0),
    };
    AutoAlignDrag.update(
      this.document,
      projection,
      grammar,
      drag.ref,
      draggedCenter,
      this.geometry,
    );
    this.render();
  }

  finishAutoAlignChildDrag() {
    if (this.drag?.mode !== 'auto_align_child') return;
    const started = this.drag.started === true;
    this.drag = null;
    if (started) this.render();
  }

  beginReorderDrag(record, event) {
    return this.reorder.begin(record, event);
  }

  updateReorderDrag(event) {
    return this.reorder.update(event);
  }

  navigateSelected(direction) {
    const record = this.selectedElement();
    if (record?.kind !== 'item') return false;

    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    if (!projection || !grammar?.graph) return false;

    const candidates = FloatingGraph.directionalNeighbors(
      this.document,
      projection,
      grammar,
      record.id,
      direction,
    ).filter(candidate => this.index().get(candidate.node_ref)?.kind === 'item');

    if (candidates.length === 0) {
      this.setStatus(`no graph link ${direction}`);
      return true;
    }

    if (candidates.length > 1) {
      this.setStatus(`${candidates.length} graph links ${direction}; choose a branch explicitly`);
      return true;
    }

    this.selection.replaceRecords([candidates[0].node_ref]);
    this.refreshSelectionVisual();
    this.setStatus(`graph ${direction}`);
    return true;
  }

  childGroupsForProjection(projection, grammar) {
    if (!grammar?.graph) return [];

    const items = AutoAlignGraph.projectionItems(this.document, projection);
    const byId = new Map(items.map(item => [item.id, item]));
    const parentByChild = AutoAlignGraph.parentMap(this.document, projection, grammar, items);
    const childrenByParent = AutoAlignGraph.childrenByParent(items, parentByChild);
    const groups = [];

    for (const [parentRef, children] of childrenByParent.entries()) {
      const parentRect = this.geometry.get(parentRef);
      if (!parentRect || !byId.has(parentRef)) continue;

      for (const side of AutoAlignGraph.SIDES) {
        const members = children.filter(child =>
          AutoAlignGraph.normalizeOutputAnchor(child.output_anchor) === side
        );
        if (!members.length) continue;

        const subtreeRefs = new Set();
        const queue = members.map(child => child.id);
        while (queue.length) {
          const ref = queue.shift();
          if (subtreeRefs.has(ref)) continue;
          subtreeRefs.add(ref);
          for (const child of childrenByParent.get(ref) ?? []) queue.push(child.id);
        }

        // The layout handle belongs to this exact parent node and its
        // immediate child group. Descendant subtrees move with the group, but
        // must not participate in calculating the handle/junction parent
        // geometry; otherwise a nested group's extent can pull this handle
        // toward the previous/nested handle instead of its owning node.
        const memberRects = members
          .map(child => this.geometry.get(child.id))
          .filter(Boolean);
        if (!memberRects.length) continue;

        const groupBounds = {
          left: Math.min(...memberRects.map(rect => rect.x - rect.w / 2)),
          right: Math.max(...memberRects.map(rect => rect.x + rect.w / 2)),
          top: Math.min(...memberRects.map(rect => rect.y - rect.h / 2)),
          bottom: Math.max(...memberRects.map(rect => rect.y + rect.h / 2)),
        };
        const parentBounds = AutoAlignLayout.rectBounds(parentRect);
        const groupCenterX = (groupBounds.left + groupBounds.right) / 2;
        const groupCenterY = (groupBounds.top + groupBounds.bottom) / 2;

        let junctionX = groupCenterX;
        let junctionY = groupCenterY;
        if (side === 'right') junctionX = (parentBounds.right + groupBounds.left) / 2;
        if (side === 'left') junctionX = (parentBounds.left + groupBounds.right) / 2;
        if (side === 'bottom') junctionY = (parentBounds.bottom + groupBounds.top) / 2;
        if (side === 'top') junctionY = (parentBounds.top + groupBounds.bottom) / 2;

        // One primary-link routing authority: the layout handle IS the
        // parent↔child-group junction. Moving it moves child_group_position;
        // renderer and interaction therefore observe the same point.
        const handleX = junctionX;
        const handleY = junctionY;

        groups.push({
          parent_ref: parentRef,
          side,
          child_refs: members.map(child => child.id),
          subtree_refs: [...subtreeRefs],
          junction_x: junctionX,
          junction_y: junctionY,
          handle_x: handleX,
          handle_y: handleY,
        });
      }
    }
    return groups;
  }

  primaryLinkGroupsForProjection(projection, grammar) {
    if (!grammar?.graph) return [];

    const items = AutoAlignGraph.projectionItems(this.document, projection);
    const byId = new Map(items.map(item => [item.id, item]));
    const grouped = new Map();

    for (const link of AutoAlignGraph.topologyLinks(this.document, projection, grammar)) {
      const source = byId.get(link.source_ref);
      const target = byId.get(link.target_ref);
      if (!source || !target) continue;

      const side = AutoAlignGraph.normalizeOutputAnchor(target.output_anchor);
      const key = `${source.id}:${side}`;
      if (!grouped.has(key)) grouped.set(key, {
        parent_ref: source.id,
        side,
        links: [],
        child_refs: [],
      });
      const group = grouped.get(key);
      group.links.push(link);
      group.child_refs.push(target.id);
    }

    const result = [];
    for (const group of grouped.values()) {
      const parentRect = this.geometry.get(group.parent_ref);
      if (!parentRect) continue;

      const childRects = group.child_refs
        .map(ref => this.geometry.get(ref))
        .filter(Boolean);
      if (!childRects.length) continue;

      const groupBounds = {
        left: Math.min(...childRects.map(rect => rect.x - rect.w / 2)),
        right: Math.max(...childRects.map(rect => rect.x + rect.w / 2)),
        top: Math.min(...childRects.map(rect => rect.y - rect.h / 2)),
        bottom: Math.max(...childRects.map(rect => rect.y + rect.h / 2)),
      };
      const parentBounds = AutoAlignLayout.rectBounds(parentRect);
      const groupCenterX = (groupBounds.left + groupBounds.right) / 2;
      const groupCenterY = (groupBounds.top + groupBounds.bottom) / 2;

      let junctionX = groupCenterX;
      let junctionY = groupCenterY;
      if (group.side === 'right') junctionX = (parentBounds.right + groupBounds.left) / 2;
      if (group.side === 'left') junctionX = (parentBounds.left + groupBounds.right) / 2;
      if (group.side === 'bottom') junctionY = (parentBounds.bottom + groupBounds.top) / 2;
      if (group.side === 'top') junctionY = (parentBounds.top + groupBounds.bottom) / 2;

      result.push({
        ...group,
        junction_x: junctionX,
        junction_y: junctionY,
      });
    }
    return result;
  }

  openChildGroupSettings(projection, groupState) {
    const current = AutoAlignGraph.childGroupSettings(
      projection,
      groupState.parent_ref,
      groupState.side,
    );

    const modes = [
      { value: 'top_down_horizontal', label: 'Top-down horizontal' },
      { value: 'left_right_vertical', label: 'Left-right vertical' },
      { value: 'top_down_array', label: 'Top-down array' },
      { value: 'left_right_array', label: 'Left-right array' },
    ];

    return this.openContextMenu({
      id: 'child-group-settings',
      kind: 'form',
      title: `Group settings · ${groupState.side}`,
      data: {
        projection_ref: projection.id,
        parent_ref: groupState.parent_ref,
        side: groupState.side,
      },
      fields: [
        {
          id: 'layout_mode',
          label: 'Layout',
          type: 'select',
          value: current.layout_mode,
          options: modes,
        },
        {
          id: 'array_width',
          label: 'Array width',
          type: 'number',
          value: current.array_width,
          min: 1,
          step: 1,
          enabledWhen: values => String(values.layout_mode ?? '').endsWith('_array'),
        },
      ],
      submitLabel: 'Apply',
      onSubmit: values => {
        try {
          AutoAlignGraph.setChildGroupSettings(
            projection,
            groupState.parent_ref,
            groupState.side,
            {
              layout_mode: values.layout_mode,
              array_width: Number(values.array_width),
            },
          );
          this.render();
          const label = modes.find(mode => mode.value === values.layout_mode)?.label ?? values.layout_mode;
          this.setStatus(`group ${groupState.side}: ${label}`);
          return true;
        } catch (error) {
          this.diagnostics.captureError(error, 'child_group_settings');
          this.setStatus(error?.message ?? 'group settings rejected');
          return false;
        }
      },
    });
  }

  beginChildGroupDrag(projection, grammar, groupState, event) {
    if (event.button !== 0) return;
    const context = AutoAlignDrag.childGroupDragContext(
      projection,
      groupState.parent_ref,
      groupState.side,
    );
    if (!context) return;

    event.preventDefault();
    event.stopPropagation();
    const point = this.clientToWorld(event.clientX, event.clientY);
    this.closePalette();
    this.selection.clearRecords();
    this.selection.clearLink();
    this.childGroupDrag = {
      projection_ref: projection.id,
      grammar_id: grammar.id,
      parent_ref: groupState.parent_ref,
      side: groupState.side,
      context,
      ...this.position.beginChildGroupDrag(projection, groupState),
      gesture: DragGesture.beginPointer({
        ref: groupState.parent_ref,
        kind: 'child_group',
        event,
        world: point,
        context: { side: groupState.side },
      }),
      started: false,
    };
    // Do not capture the pointer to the canvas here. Child-group drag is
    // already tracked on window, and canvas capture retargets the click/dblclick
    // sequence away from the handle (opening the canvas "New Parent" menu instead).
  }

  updateChildGroupDrag(event) {
    const drag = this.childGroupDrag;
    if (!drag) return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    const move = DragGesture.movementPointer(drag.gesture, event, { world: point });
    if (!move) return;
    drag.started = drag.gesture.started;

    const projection = this.document.projections.find(candidate => candidate.id === drag.projection_ref);
    if (!projection) return;
    AutoAlignDrag.updateChildGroup(
      projection,
      drag.context,
      move.delta,
    );
    this.position.updateChildGroupDrag(drag, move);
    this.render();
  }

  finishChildGroupDrag() {
    const drag = this.childGroupDrag;
    if (!drag) return;
    this.childGroupDrag = null;

    // A plain click is also the first half of a double-click. Do not replace
    // the handle DOM unless an actual drag occurred, otherwise dblclick can
    // never reach the same handle to open its settings.
    if (!drag.started) return;

    const position = AutoAlignGraph.childGroupPosition(
      this.document.projections.find(candidate => candidate.id === drag.projection_ref),
      drag.parent_ref,
      drag.side,
    );
    this.setStatus(
      `child group ${drag.side}: ${Math.round(position[0])}, ${Math.round(position[1])}`,
    );
    this.render();
  }

  renderChildGroupHandles(projection, grammar) {
    const group = svg('g', {
      class: 'ssvg-child-group-handles',
      'data-projection-ref': projection.id,
    });

    for (const state of this.childGroupsForProjection(projection, grammar)) {
      const handle = svg('g', {
        class: 'ssvg-child-group-handle',
        transform: `translate(${state.handle_x} ${state.handle_y})`,
        'data-parent-ref': state.parent_ref,
        'data-side': state.side,
      });
      handle.append(
        svg('circle', {
          class: 'ssvg-child-group-handle-hit',
          cx: 0,
          cy: 0,
          r: 14,
        }),
        svg('circle', {
          class: 'ssvg-child-group-handle-ring',
          cx: 0,
          cy: 0,
          r: 7,
        }),
        svg('circle', {
          class: 'ssvg-child-group-handle-dot',
          cx: 0,
          cy: 0,
          r: 2.5,
        }),
      );
      handle.addEventListener('pointerdown', event =>
        this.beginChildGroupDrag(projection, grammar, state, event)
      );
      handle.addEventListener('dblclick', event => {
        event.preventDefault();
        event.stopPropagation();
        this.openChildGroupSettings(projection, state);
      });
      group.append(handle);
    }

    return group.childNodes.length ? group : null;
  }

  bindCanvas() {
    return this.interaction.bind();
  }

  clientToWorld(clientX, clientY) {
    return EditorGeometry.clientToWorld(this.canvas, this.view, clientX, clientY);
  }

  worldToClient(x, y) {
    return EditorGeometry.worldToClient(this.canvas, this.view, x, y);
  }

  linkPath(source, target, sourceSide = null, targetSide = null) {
    return EditorGeometry.linkPath(source, target, sourceSide, targetSide);
  }

  orthogonalLinkPath(source, target, sourceSide = null, targetSide = null) {
    return EditorGeometry.orthogonalLinkPath(source, target, sourceSide, targetSide);
  }

  bundledLinkPath(source, junction, target, sourceSide = null, targetSide = null, angular = false) {
    return EditorGeometry.bundledLinkPath(
      source,
      junction,
      target,
      sourceSide,
      targetSide,
      angular,
    );
  }

  openFlowLinkEditor(link, recordMap) {
    const source = recordMap.get(link.source_ref);
    const projection = source ? this.projectionFor(source) : null;
    const projectionEditor = projection
      ? ProjectionRegistry.capability(projection.type, 'editor')
      : null;
    return projectionEditor?.openLink?.(this, link, recordMap) ?? null;
  }

  renderLink(link, recordMap) {
    const source = recordMap.get(link.source_ref);
    const target = recordMap.get(link.target_ref);
    if (!source || !target) return null;

    const sourceVisual = this.visualRecord(source);
    const targetVisual = this.visualRecord(target);
    const graphContext = this.graphLinkGrammar(link);
    if (graphContext && (!link.source_anchor || !link.target_anchor)) {
      throw new Error(`FloatingGraph topology Link lacks explicit anchor state: ${link.id}`);
    }
    const fallbackPair = link.source_anchor && link.target_anchor
      ? {
          sourceSide: link.source_anchor,
          targetSide: link.target_anchor,
          source: WebSvgAnchors.anchorPoint(sourceVisual, link.source_anchor),
          target: WebSvgAnchors.anchorPoint(targetVisual, link.target_anchor),
        }
      : WebSvgAnchors.closestAnchorPair(sourceVisual, targetVisual);

    const crossProjection = source.projection_ref !== target.projection_ref;
    const sourceProjection = this.projectionFor(source);
    const targetProjection = this.projectionFor(target);
    const sourceProjectionEditor = sourceProjection
      ? ProjectionRegistry.capability(sourceProjection.type, 'editor')
      : null;
    const linkPresentation = !crossProjection
      ? sourceProjectionEditor?.linkPresentation?.(this, {
          link,
          source,
          target,
          sourceProjection,
          targetProjection,
          sourceVisual,
          targetVisual,
          fallbackPair,
        }) ?? null
      : null;
    const pair = linkPresentation?.pair ?? fallbackPair;

    // Connector geometry is shared FloatType projection state. Both the legacy General graph and
    // Flowchart default to curved; a child group may explicitly opt into angular.
    const groupSide = graphContext
      ? AutoAlignGraph.normalizeOutputAnchor(target.output_anchor)
      : null;
    const connectorType = !crossProjection && sourceProjection && groupSide
      ? AutoAlignGraph.childGroupSettings(sourceProjection, source.id, groupSide).connector_type
      : 'curved';
    const angularConnector = connectorType === 'angular';

    const linkStyle = SsvgModel.linkType(link.link_type);
    let bundle = null;
    if (graphContext && !crossProjection) {
      bundle = this.primaryLinkGroupsForProjection(
        graphContext.projection,
        graphContext.grammar,
      ).find(groupState =>
        groupState.parent_ref === source.id
        && groupState.side === groupSide
        && groupState.child_refs.includes(target.id)
      ) ?? null;
    }

    const primaryPair = bundle ? fallbackPair : pair;
    const pathData = bundle
      ? this.bundledLinkPath(
          primaryPair.source,
          [bundle.junction_x, bundle.junction_y],
          primaryPair.target,
          primaryPair.sourceSide,
          primaryPair.targetSide,
          false,
        )
      : angularConnector
        ? this.orthogonalLinkPath(pair.source, pair.target, pair.sourceSide, pair.targetSide)
        : this.linkPath(pair.source, pair.target, pair.sourceSide, pair.targetSide);

    const group = svg('g', {
      class: `ssvg-link-group${(linkPresentation?.classes ?? []).map(name => ` ${name}`).join('')}${angularConnector ? ' ssvg-link-angular' : ''}${crossProjection ? ' ssvg-link-cross-projection' : ''}${link.aggregate ? ' ssvg-link-aggregate' : ''}${this.selectedLinkRef === link.id ? ' selected' : ''}${this.flowTrace?.links?.has(link.id) ? ' ssvg-flow-active' : ''}`,
      'data-link-ref': link.id,
      'data-link-type': link.link_type ?? 'relation',
      'data-source-projection-ref': source.projection_ref ?? '',
      'data-target-projection-ref': target.projection_ref ?? '',
    });

    group.append(
      svg('path', {
        class: 'ssvg-link',
        d: pathData,
        stroke: crossProjection ? (linkStyle?.color ?? '#9fb2ca') : '',
        'marker-end': linkPresentation?.markerEnd ?? '',
        'data-source-anchor': primaryPair.sourceSide ?? '',
        'data-target-anchor': primaryPair.targetSide ?? '',
      }),
    );

    const hit = svg('path', {
      class: `ssvg-link-hit${crossProjection ? ' ssvg-link-cross-projection-hit' : ''}`,
      d: pathData,
      'data-link-ref': link.id,
    });
    hit.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      this.selection.clearRecords();
      if (link.aggregate) {
        this.selection.clearLink();
        this.setStatus('Entity-level relation is aggregated · zoom in to edit exact Links');
      } else {
        this.selection.selectLink(link.id);
      }
      this.render();
    });
    hit.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      if (link.aggregate) return;
      this.selection.clearRecords();
      this.selection.selectLink(link.id);
      this.openFlowLinkEditor(link, recordMap);
    });
    group.append(hit);

    if (!link.aggregate && this.graphLinkGrammar(link)) {
      for (const [endpoint, point] of [['source', primaryPair.source], ['target', primaryPair.target]]) {
        const handle = svg('circle', {
          class: `ssvg-link-endpoint ssvg-link-endpoint-${endpoint}`,
          cx: point[0],
          cy: point[1],
          r: 6,
          'data-link-ref': link.id,
          'data-endpoint': endpoint,
        });
        handle.addEventListener('pointerdown', event => this.beginLinkEndpointDrag(link, endpoint, event));
        group.append(handle);
      }
    }

    return group;
  }

  renderAnchor(group, record, side, rect) {
    const id = `${record.id}:${side}`;
    const hovered = this.hoverAnchorId === id;
    const local = { ...record, x: 0, y: 0, w: rect.w, h: rect.h };
    const [x, y] = WebSvgAnchors.anchorPoint(local, side);
    const canonicalTarget = this.anchors.canonicalTarget(record);
    const anchor = svg('g', {
      class: `ssvg-anchor${hovered ? ' hovered' : ''}`,
      'data-anchor-type': canonicalTarget?.type ?? '',
      'data-anchor-entity-ref': canonicalTarget?.entity_ref ?? '',
      'data-anchor-property-ref': canonicalTarget?.property_ref ?? '',
      'data-anchor-id': id,
      'data-record-ref': record.id,
      'data-side': side,
    });

    anchor.append(
      svg('circle', { class: 'ssvg-anchor-hit', cx: x, cy: y, r: 10 }),
      svg('circle', { class: 'ssvg-anchor-dot', cx: x, cy: y, r: 4 }),
    );
    anchor.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      this.addFromAnchor(record, side, event.clientX, event.clientY);
    });
    anchor.addEventListener('pointerdown', event => this.beginAnchorDrag(record, side, event));
    group.append(anchor);
  }

  renderOperationControls(group, record, rect) {
    return this.controls.renderOperationControls(group, record, rect);
  }

  renderAddControl(group, record, rect) {
    return this.controls.renderAddControl(group, record, rect);
  }

  renderReorderHandle(group, record, rect) {
    return this.controls.renderReorderHandle(group, record, rect);
  }

  matrixCellState(record) {
    if (record?.kind !== 'box' || record.role !== 'cell') return null;
    return SemanticCommands.matrixCellContext(
      this.document,
      record.id,
      this.matrixLinkTypeForRecord(record),
    );
  }

  matrixCellIsSelectable(record) {
    return this.matrixCellState(record)?.ready === true;
  }

  bindRecordInteraction(group, record, rect) {
    group.addEventListener('click', event => {
      event.stopPropagation();

      if (event.ctrlKey && event.shiftKey && this.activeViewRef === 'all') {
        this.toggleAllParentSelection(record);
        return;
      }

      if (record.kind === 'item') {
        const projection = this.projectionFor(record);
        const projectionEditor = projection
          ? ProjectionRegistry.capability(projection.type, 'editor')
          : null;
        if (projectionEditor?.activateRecord?.(this, record) === true) {
          this.selection.clearLink();
          this.selection.replaceRecords([record.id]);
          return;
        }
      }

      if (record.kind === 'box' && record.role === 'cell' && this.matrixCellIsSelectable(record)) {
        const toggled = SemanticCommands.toggleMatrixCell(
          this.document,
          record.id,
          this.matrixLinkTypeForRecord(record),
        );
        this.selection.replaceRecords([record.id]);
        this.render();
        this.setStatus(toggled.value ? 'canonical Link exists' : 'canonical Link removed');
        return;
      }
      this.selection.clearLink();
      if (event.ctrlKey || event.shiftKey) {
        this.selection.toggleRecord(record.id);
      } else {
        this.selection.replaceRecords([record.id]);
      }
      this.refreshSelectionVisual();
    });

    group.addEventListener('dblclick', event => {
      if (event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control') || event.target.closest?.('.ssvg-auto-align-control')) return;
      event.preventDefault();
      event.stopPropagation();

      const definition = this.definitionFor(record);
      if (record.kind === 'box' && definition?.defaults?.layout?.label_position === 'outside' && !event.target.closest?.('.ssvg-box-label') && !this.isMasterNode(record)) return;

      this.selection.replaceRecords([record.id]);
      this.refreshSelectionVisual();

      if (this.isMasterNode(record)) {
        const projection = this.projectionFor(record);
        if (projection) this.openProjectionSettings(projection);
        return;
      }
      this.editSelected();
    });

    group.addEventListener('pointerdown', event => {
      if (event.ctrlKey && event.shiftKey && this.activeViewRef === 'all') {
        event.stopPropagation();
        return;
      }
      if (event.button !== 0 || event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-reorder-handle') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control') || event.target.closest?.('.ssvg-auto-align-control')) return;
      event.stopPropagation();

      if (this.reorderOnlyParent(record)) return;

      // Select immediately on primary pointerdown. Drag gestures capture the
      // pointer on the stable canvas, so the browser may not dispatch the
      // subsequent click back to this record when no drag threshold is crossed.
      // Plain selection is idempotent if a click is also delivered.
      if (!event.ctrlKey && !event.shiftKey) {
        this.selection.clearLink();
        this.selection.replaceRecords([record.id]);
        this.refreshSelectionVisual();
      }

      const point = this.clientToWorld(event.clientX, event.clientY);
      const projection = this.projectionFor(record);
      const grammar = projection ? ProjectionRegistry.get(projection.type) : null;

      if (projection && this.isMasterNode(record)) {
        const masterMode = this.position.masterDragMode(record, projection, grammar);
        if (masterMode === 'projection') {
          this.drag = {
            mode: 'projection',
            ref: record.id,
            projection_ref: projection.id,
            ...this.position.beginProjectionDrag(projection),
            gesture: DragGesture.beginPointer({
              ref: record.id,
              kind: 'projection',
              event,
              world: point,
              captureTarget: this.canvas,
            }),
            started: false,
          };
          return;
        }
      }

      if (record.kind === 'item' && projection && grammar?.auto_align) {
        const context = AutoAlignDrag.dragContext(this.document, projection, grammar, record.id);
        if (context) {
          this.drag = {
            mode: 'auto_align_child',
            ref: record.id,
            projection_ref: projection.id,
            offset: {
              x: point.x - rect.x,
              y: point.y - rect.y,
            },
            gesture: DragGesture.beginPointer({
              ref: record.id,
              kind: 'auto_align_child',
              event,
              world: point,
              // Capture on the stable canvas, never on the replaceable ITEM DOM.
              // The node may re-render while it moves between the four host
              // output-anchor groups, but the pointer gesture must stay alive.
              captureTarget: this.canvas,
            }),
            started: false,
          };
          return;
        }
        // Auto Align only constrains nodes that actually have a topology host.
        // A disconnected/root ITEM remains a normal free-drag item.
      }

      if (record.kind === 'box') {
        const projection = this.projectionFor(record);
        if (!projection || record.parent_ref !== projection.group_ref) return;
        this.drag = {
          mode: 'projection',
          ref: record.id,
          projection_ref: projection.id,
          ...this.position.beginProjectionDrag(projection),
          gesture: DragGesture.beginPointer({
            ref: record.id,
            kind: 'projection',
            event,
            world: point,
            captureTarget: this.canvas,
          }),
          started: false,
        };
      } else {
        this.drag = {
          mode: 'item',
          ref: record.id,
          ...this.position.beginItemDrag(record, projection, grammar),
          gesture: DragGesture.beginPointer({
            ref: record.id,
            kind: 'item',
            event,
            world: point,
            offset: {
              x: point.x - rect.x,
              y: point.y - rect.y,
            },
            captureTarget: this.canvas,
          }),
          started: false,
        };
      }
    });
  }

  refreshSelectionVisual() {
    for (const group of this.world.querySelectorAll('.ssvg-item,.ssvg-box')) {
      const ref = group.getAttribute('data-item-ref') ?? group.getAttribute('data-box-ref');
      group.classList.toggle('selected', this.selected.has(ref));
    }
  }

  renderBox(record) {
    const rect = this.geometry.get(record.id);
    if (!rect) return null;

    const reference = record.layout?.reference === true;
    const master = this.isMasterNode(record);
    const group = svg('g', {
      class: `ssvg-box${this.selected.has(record.id) ? ' selected' : ''}${reference ? ' ssvg-reference-box' : ''}${master ? ' ssvg-master-node' : ''}`,
      'data-box-ref': record.id,
      'data-master-node': String(master),
      'data-role': record.role,
      'data-value': record.role === 'cell'
        ? String(this.matrixCellState(record)?.value === true)
        : '',
      'data-ready': record.role === 'cell'
        ? String(this.matrixCellState(record)?.ready === true)
        : '',
      transform: `translate(${rect.x} ${rect.y})`,
    });

    group.append(svg('rect', {
      class: 'ssvg-box-fill',
      x: -rect.w / 2,
      y: -rect.h / 2,
      width: rect.w,
      height: rect.h,
      rx: record.role === 'cell' || record.role === 'field' ? 0 : 4,
      ry: record.role === 'cell' || record.role === 'field' ? 0 : 4,
    }));

    const x1 = -rect.w / 2;
    const x2 = rect.w / 2;
    const y1 = -rect.h / 2;
    const y2 = rect.h / 2;
    const sideGeometry = {
      top: [x1, y1, x2, y1],
      right: [x2, y1, x2, y2],
      bottom: [x1, y2, x2, y2],
      left: [x1, y1, x1, y2],
    };
    for (const [side, [sx, sy, tx, ty]] of Object.entries(sideGeometry)) {
      const stroke = record.stroke?.[side];
      if (stroke?.enabled !== true) continue;
      group.append(svg('line', {
        class: `ssvg-box-stroke ssvg-box-stroke-${side}`,
        x1: sx,
        y1: sy,
        x2: tx,
        y2: ty,
        stroke: stroke.color,
      }));
    }

    const labelPosition = record.layout?.label_position ?? 'inside';
    if (record.role === 'field' && record.entity_ref && record.property_ref) {
      const property = SemanticCommands.schemaProperty(
        this.document,
        record.entity_ref,
        record.property_ref,
      );
      const typeLabel = SemanticCommands.schemaPropertyType(property) || 'untyped';
      const left = -rect.w / 2;
      const nameWidth = rect.w * 0.42;
      const typeWidth = rect.w * 0.30;
      const valueWidth = rect.w - nameWidth - typeWidth;
      const centers = [
        left + nameWidth / 2,
        left + nameWidth + typeWidth / 2,
        left + nameWidth + typeWidth + valueWidth / 2,
      ];
      const dividers = [left + nameWidth, left + nameWidth + typeWidth];

      for (const x of dividers) {
        group.append(svg('line', {
          class: 'ssvg-schema-column-divider',
          x1: x,
          y1: -rect.h / 2,
          x2: x,
          y2: rect.h / 2,
        }));
      }

      const nameTarget = svg('g', {
        class: 'ssvg-schema-target ssvg-schema-property-target',
        'data-target-kind': 'schema_property',
        'data-entity-ref': record.entity_ref,
        'data-property-ref': record.property_ref,
      });
      const nameText = svg('text', {
        class: 'ssvg-box-label ssvg-schema-cell-label',
        x: centers[0],
        y: 3,
      });
      nameText.textContent = record.property_ref;
      nameTarget.append(nameText);
      group.append(nameTarget);

      const typeText = svg('text', {
        class: 'ssvg-box-label ssvg-schema-cell-label',
        x: centers[1],
        y: 3,
        'data-schema-column': 'type',
      });
      typeText.textContent = typeLabel;
      group.append(typeText);

      const valueTarget = svg('g', {
        class: 'ssvg-schema-target ssvg-state-value-target',
        'data-target-kind': 'state_value',
        'data-entity-ref': record.entity_ref,
        'data-property-ref': record.property_ref,
      });
      const valueText = svg('text', {
        class: 'ssvg-box-label ssvg-schema-cell-label ssvg-schema-value-label',
        x: centers[2],
        y: 3,
      });
      const runtimeValue = SemanticCommands.schemaRuntimeValue(this.document, record);
      valueText.textContent = runtimeValue === undefined
        ? '—'
        : typeof runtimeValue === 'string'
          ? runtimeValue
          : JSON.stringify(runtimeValue);
      valueTarget.append(valueText);
      group.append(valueTarget);
    } else if (record.label) {
      const outside = labelPosition === 'outside';
      const label = svg('text', {
        class: `ssvg-box-label${outside ? ' ssvg-box-label-outside' : ''}`,
        x: outside ? -rect.w / 2 : 0,
        y: outside ? -rect.h / 2 - 4 : 3,
      });
      label.textContent = outside ? String(record.label).toUpperCase() : record.label;
      group.append(label);
    }

    if (!reference) {
      // Keep the outline mounted at all times. Selection changes may happen on
      // a plain click without a render; CSS visibility follows the group's
      // .selected class immediately.
      group.append(svg('rect', {
        class: 'ssvg-selection-outline',
        x: -rect.w / 2,
        y: -rect.h / 2,
        width: rect.w,
        height: rect.h,
        rx: 5,
        ry: 5,
      }));
    }

    this.renderOperationControls(group, record, rect);
    this.renderAddControl(group, record, rect);
    for (const side of this.anchorSides(record)) this.renderAnchor(group, record, side, rect);
    this.renderReorderHandle(group, record, rect);
    this.bindRecordInteraction(group, record, rect);
    return group;
  }

  renderItem(record) {
    const rect = this.geometry.get(record.id);
    if (!rect) return null;

    const master = this.isMasterNode(record);
    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    const projectionEditor = projection
      ? ProjectionRegistry.capability(projection.type, 'editor')
      : null;
    const itemPresentation = projectionEditor?.itemPresentation?.(this, record, rect) ?? null;
    const readiness = itemPresentation?.readiness ?? null;
    const group = svg('g', {
      class: `ssvg-item${this.selected.has(record.id) ? ' selected' : ''}${master ? ' ssvg-master-node' : ''}${this.flowTrace?.nodes?.has(record.id) ? ' ssvg-flow-active' : ''}`,
      'data-item-ref': record.id,
      'data-readiness': readiness?.status ?? 'not-applicable',
      'aria-label': readiness
        ? `${record.label}: readiness ${readiness.status}. ${readiness.diagnostics.join('; ')}`
        : record.label,
      'data-master-node': String(master),
      'data-type': record.item_type,
      'data-projection-type': this.projectionFor(record)?.type ?? '',
      transform: `translate(${rect.x} ${rect.y})`,
    });

    const itemShape = className => {
      const common = className ? { class: className } : {};
      if (record.item_type === 'decision' || record.item_type === 'milestone') {
        return svg('polygon', {
          ...common,
          points: `0,${-rect.h/2} ${rect.w/2},0 0,${rect.h/2} ${-rect.w/2},0`,
        });
      }
      if (['start', 'end', 'terminal'].includes(record.item_type)) {
        return svg('rect', {
          ...common,
          x: -rect.w/2,
          y: -rect.h/2,
          width: rect.w,
          height: rect.h,
          rx: rect.h/2,
          ry: rect.h/2,
        });
      }
      return svg('rect', {
        ...common,
        x: -rect.w/2,
        y: -rect.h/2,
        width: rect.w,
        height: rect.h,
        rx: 7,
        ry: 7,
      });
    };

    group.append(itemShape());

    // Keep selection chrome mounted so click-only selection becomes visible
    // through the group's .selected class without replacing the node DOM.
    // This also preserves double-click behavior.
    group.append(itemShape('ssvg-selection-outline'));

    const labelFit = fitNodeLabel(record.label, rect.w, rect.h);
    const clipId = nodeLabelClipId(record.id);
    const clipDefs = svg('defs');
    const clipPath = svg('clipPath', {
      id: clipId,
      clipPathUnits: 'userSpaceOnUse',
    });
    clipPath.append(svg('rect', {
      x: -rect.w / 2 + labelFit.paddingX,
      y: -rect.h / 2 + labelFit.paddingY,
      width: Math.max(1, rect.w - labelFit.paddingX * 2),
      height: Math.max(1, rect.h - labelFit.paddingY * 2),
    }));
    clipDefs.append(clipPath);
    group.append(clipDefs);

    const label = svg('text', {
      class: 'ssvg-label',
      x: 0,
      y: -((labelFit.lines.length - 1) * labelFit.lineHeight) / 2,
      style: `font-size:${labelFit.fontSize}px`,
      'clip-path': `url(#${clipId})`,
      'data-label-ref': record.id,
      'data-label-clipped': String(labelFit.clipped),
    });
    labelFit.lines.forEach((line, index) => {
      const tspan = svg('tspan', {
        x: 0,
        dy: index === 0 ? 0 : labelFit.lineHeight,
      });
      tspan.textContent = line;
      label.append(tspan);
    });
    group.append(label);

    itemPresentation?.decorate?.({ group, label, record, rect });

    if (grammar?.auto_align) this.controls.renderAutoAlignControl(group, record, rect);
    for (const side of this.anchorSides(record)) this.renderAnchor(group, record, side, rect);
    this.renderReorderHandle(group, record, rect);
    this.bindRecordInteraction(group, record, rect);
    return group;
  }

  renderAnchorPreview(recordMap) {
    if (!this.anchorDrag) return null;
    const sourceRecord = recordMap.get(this.anchorDrag.source_ref);
    if (!sourceRecord) return null;
    const source = WebSvgAnchors.anchorPoint(this.visualRecord(sourceRecord), this.anchorDrag.source_side);
    const target = this.anchorDrag.target
      ? [this.anchorDrag.target.world_x, this.anchorDrag.target.world_y]
      : [this.anchorDrag.pointer.x, this.anchorDrag.pointer.y];
    return svg('path', {
      class: 'ssvg-link ssvg-link-preview',
      d: this.linkPath(
        source,
        target,
        this.anchorDrag.source_side,
        this.anchorDrag.target?.side ?? null,
      ),
    });
  }

  renderLinkEndpointPreview(recordMap) {
    const drag = this.linkEndpointDrag;
    if (!drag?.started) return null;

    const link = this.document.links.find(candidate => candidate.id === drag.link_ref);
    if (!link) return null;
    const sourceRecord = recordMap.get(link.source_ref);
    const targetRecord = recordMap.get(link.target_ref);
    if (!sourceRecord || !targetRecord) return null;

    const sourceVisual = this.visualRecord(sourceRecord);
    const targetVisual = this.visualRecord(targetRecord);
    const pair = link.source_anchor && link.target_anchor
      ? {
          source: WebSvgAnchors.anchorPoint(sourceVisual, link.source_anchor),
          target: WebSvgAnchors.anchorPoint(targetVisual, link.target_anchor),
        }
      : WebSvgAnchors.closestAnchorPair(sourceVisual, targetVisual);

    const pointer = drag.target
      ? [drag.target.world_x, drag.target.world_y]
      : [drag.pointer.x, drag.pointer.y];

    const source = drag.endpoint === 'source' ? pointer : pair.source;
    const target = drag.endpoint === 'target' ? pointer : pair.target;
    const sourceSide = drag.endpoint === 'source'
      ? drag.target?.side ?? null
      : pair.sourceSide;
    const targetSide = drag.endpoint === 'target'
      ? drag.target?.side ?? null
      : pair.targetSide;
    return svg('path', {
      class: 'ssvg-link ssvg-link-preview ssvg-link-rewire-preview',
      d: this.linkPath(source, target, sourceSide, targetSide),
    });
  }

  renderProjectionLabel(projection, bounds) {
    const root = projection.root_ref ? this.index().get(projection.root_ref)?.record ?? null : null;
    const grammar = ProjectionRegistry.get(projection.type);
    const label = svg('text', {
      class: 'ssvg-projection-label',
      x: bounds.x + 8,
      y: bounds.y - 8,
      'data-projection-label': projection.id,
      'data-node-ref': root?.id ?? '',
      tabindex: '0',
    });
    label.textContent = root?.label || grammar.label || projection.type;

    label.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const point = this.clientToWorld(event.clientX, event.clientY);
      this.drag = {
        mode: 'projection',
        ref: root?.id ?? projection.id,
        projection_ref: projection.id,
        start_origin_x: projection.origin?.[0] ?? 0,
        start_origin_y: projection.origin?.[1] ?? 0,
        gesture: DragGesture.beginPointer({
          ref: root?.id ?? projection.id,
          kind: 'projection',
          event,
          world: point,
          captureTarget: this.canvas,
        }),
        started: false,
      };
    });

    label.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!root) return;
      this.selection.clearLink();
      this.selection.replaceRecords([root.id]);
      this.refreshSelectionVisual();
    });

    label.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!root) {
        this.setStatus('projection label has no explicit root node');
        return;
      }
      this.selection.replaceRecords([root.id]);
      this.refreshSelectionVisual();
      this.editSelected();
    });

    return label;
  }

  render() {
    return this.renderer.render();
  }

  snapshot() {
    return structuredClone(this.document);
  }
}
