import { SsvgModel } from './core/model.js';
import { SsvgAnchors } from './core/anchors.js';
import { BoxLayout } from './core/box_layout.js';
import { AutoAlignLayout } from './core/auto_align_layout.js';
import { AutoAlignGraph } from './core/auto_align_graph.js';
import { AutoAlignDrag } from './core/auto_align_drag.js';
import { FloatingGraph } from './core/floating_graph.js';
import { FloatingGraphRuntime } from './core/floating_graph_runtime.js';
import { FlowReadiness } from './core/flow_readiness.js';
import { FloatingPorts } from './core/floating_ports.js';
import { SemanticCommands } from './core/semantic_commands.js';
import { CanonicalLinkAdapter } from './core/canonical_link_adapter.js';
import { ProjectionRegistry } from './projections/index.js';
import { DensityAdaptiveTargeting } from '../webgui/density_adaptive_targeting.js';
import '../webgui/context_menu.js';
import { downloadCurrentWorkspacePackage } from './core/export.js';
import { SsvgPackageModel } from './core/package_model.js';
import '../structure_brand.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function button(text, onClick, attrs = {}) {
  const node = document.createElement('button');
  node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  node.addEventListener('click', onClick);
  return node;
}

function sideOffset(record, side) {
  const horizontal = Math.max(180, record.w / 2 + 110);
  const vertical = Math.max(110, record.h / 2 + 80);
  if (side === 'left') return [-horizontal, 0];
  if (side === 'right') return [horizontal, 0];
  if (side === 'top') return [0, -vertical];
  return [0, vertical];
}

export class SsvgEditor {
  constructor(root, { persistedState = null, onPersist = null, diagnostics = true } = {}) {
    this.root = root;
    this.diagnosticsEnabled = diagnostics !== false;
    this.errorLog = [];
    this.errorButton = null;
    this.browserTestsButton = null;
    this.globalErrorHandlers = null;
    this.document = SsvgModel.createDocument();
    this.geometry = new Map();
    this.selected = new Set();
    this.drag = null;
    this.reorderDrag = null;
    this.panDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
    this.selectedLinkRef = null;
    this.hoverAnchorId = null;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.projectionSequence = 0;
    this.palette = null;
    this.contextMenu = null;
    this.autoAlignEnabled = true;
    this.onPersist = typeof onPersist === 'function' ? onPersist : null;
    this.persistTimer = null;
    this.lastPersistedJson = null;
    this.flowRuntimeState = FloatingGraphRuntime.createState();
    this.flowTrace = { nodes: new Set(), links: new Set(), token: null };

    // Workspace projection state. Canonical semantics remain in this.document.
    // All is always available; user Frames are clarity/link-authoring views over
    // selected existing Parents.
    this.workspaceManifest = SsvgPackageModel.createPackage();
    this.workspaceFrames = new Map();
    this.allView = SsvgPackageModel.createAllView();
    this.activeViewRef = 'all';
    this.parentSelection = new Set();

    if (persistedState) this.restorePersistedState(persistedState);
    this.buildUi();
    if (this.diagnosticsEnabled) this.installGlobalErrorCapture();
    this.render();
    this.lastPersistedJson = JSON.stringify(this.persistedState());
  }

  persistedState() {
    this.persistActiveViewPlacements();
    return {
      version: '1.0.0',
      document: structuredClone(this.document),
      workspace_manifest: structuredClone(this.workspaceManifest),
      workspace_frames: [...this.workspaceFrames.values()].map(frame => structuredClone(frame)),
      all_view: structuredClone(this.allView),
      active_view_ref: this.activeViewRef,
      view: { x: Number(this.view.x), y: Number(this.view.y), zoom: Number(this.view.zoom) },
      projection_sequence: Number(this.projectionSequence),
      auto_align_enabled: this.autoAlignEnabled === true,
    };
  }

  restorePersistedState(state) {
    if (!state || state.version !== '1.0.0') throw new Error('unsupported persisted SSVG state');
    this.document = structuredClone(state.document);
    this.workspaceManifest = structuredClone(state.workspace_manifest);
    this.workspaceFrames = new Map((state.workspace_frames ?? []).map(frame => [frame.id, structuredClone(frame)]));
    this.allView = structuredClone(state.all_view);
    this.activeViewRef = typeof state.active_view_ref === 'string' ? state.active_view_ref : 'all';
    this.view = {
      x: Number(state.view?.x ?? 0),
      y: Number(state.view?.y ?? 0),
      zoom: Number(state.view?.zoom ?? 1),
    };
    this.projectionSequence = Number(state.projection_sequence ?? 0);
    this.autoAlignEnabled = state.auto_align_enabled !== false;

    if (this.activeViewRef !== 'all' && !this.workspaceFrames.has(this.activeViewRef)) {
      this.activeViewRef = 'all';
    }
    CanonicalLinkAdapter.rebuildDerivedLinks(this.document);

    // Explicitly transient: never restored from persisted state.
    this.selected.clear();
    this.selectedLinkRef = null;
    this.hoverAnchorId = null;
    this.drag = null;
    this.reorderDrag = null;
    this.panDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
  }

  schedulePersist() {
    if (!this.onPersist) return;
    const state = this.persistedState();
    const serialized = JSON.stringify(state);
    if (serialized === this.lastPersistedJson) return;
    clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(async () => {
      try {
        await this.onPersist(state);
        this.lastPersistedJson = serialized;
      } catch (error) {
        this.captureError(error, 'persist');
        this.setStatus(`persist failed: ${error?.message ?? error}`);
      }
    }, 120);
  }

  buildUi() {
    this.root.className = 'ssvg-surface';

    this.toolbar = document.createElement('div');
    this.toolbar.className = 'ssvg-toolbar';
    this.toolbar.append(document.createElement('structure-brand'));

    const spacer = document.createElement('span');
    spacer.className = 'spacer';
    this.toolbar.append(spacer);
    this.autoAlignButton = button('Auto align: ON', () => this.toggleAutoAlign());
    this.toolbar.append(
      this.autoAlignButton,
      button('Export', () => this.exportSsvg()),
      button('Duplicate', () => this.duplicateSelected()),
      button('Delete', () => this.deleteSelected()),
      button('Clear', () => this.reset()),
    );

    const hint = document.createElement('span');
    hint.className = 'muted';
    hint.textContent = 'All: dblclick empty = new Parent · Shift-select 2+ Parents = open/create Frame · Frames: author links';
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

    this.browserTestsButton = button('Browser tests', () => {
      this.runBrowserTests();
    }, {
      title: 'Run isolated browser smoke tests for all registered projections',
    });
    this.browserTestsButton.className = 'ssvg-diagnostic-button';

    this.errorButton = button('Errors (0)', () => {
      this.openErrorReport();
    }, {
      title: 'Open all captured Structure browser/runtime errors',
    });
    this.errorButton.className = 'ssvg-diagnostic-button ssvg-error-button';

    // Deliberately vertical: Browser tests above Errors in the bottom-right corner.
    this.diagnosticDock.append(this.browserTestsButton, this.errorButton);

    this.root.replaceChildren(
      this.canvas,
      this.toolbar,
      this.viewTabs,
      this.status,
      this.diagnosticDock,
      this.contextMenu,
    );
    this.bindCanvas();
    this.setStatus('Double-click empty canvas to create a projection');
  }

  renderViewTabs() {
    if (!this.viewTabs) return;
    this.viewTabs.replaceChildren();

    const appendTab = (ref, label) => {
      const tab = button(label, () => this.switchView(ref), {
        'data-view-ref': ref,
        'aria-pressed': String(this.activeViewRef === ref),
      });
      tab.className = `ssvg-view-tab${this.activeViewRef === ref ? ' active' : ''}`;
      this.viewTabs.append(tab);
    };

    appendTab('all', this.workspaceManifest.all_view?.label ?? 'All');
    for (const descriptor of this.workspaceManifest.frames) appendTab(descriptor.id, descriptor.label);
  }

  activeFrame() {
    return this.activeViewRef === 'all'
      ? null
      : this.workspaceFrames.get(this.activeViewRef) ?? null;
  }

  visibleProjectionRefs() {
    if (this.activeViewRef === 'all') {
      return new Set(this.document.projections.map(projection => projection.id));
    }
    const frame = this.activeFrame();
    return new Set(
      (frame?.instances ?? [])
        .filter(instance => instance.visible !== false)
        .map(instance => instance.parent_ref),
    );
  }

  isProjectionVisible(projectionRef) {
    return this.visibleProjectionRefs().has(projectionRef);
  }

  persistActiveViewPlacements() {
    if (this.activeViewRef === 'all') {
      for (const projection of this.document.projections) {
        SsvgPackageModel.setAllPlacement(this.allView, projection.id, {
          x: Number(projection.origin?.[0] ?? 0),
          y: Number(projection.origin?.[1] ?? 0),
          scale: 1,
        });
      }
      return;
    }

    const frame = this.activeFrame();
    if (!frame) return;
    const projectionMap = new Map(this.document.projections.map(projection => [projection.id, projection]));
    for (const instance of frame.instances) {
      const projection = projectionMap.get(instance.parent_ref);
      if (!projection) continue;
      instance.placement = {
        x: Number(projection.origin?.[0] ?? 0),
        y: Number(projection.origin?.[1] ?? 0),
        scale: Number(instance.placement?.scale ?? 1),
      };
    }
  }

  applyViewPlacements(viewRef) {
    const projectionMap = new Map(this.document.projections.map(projection => [projection.id, projection]));

    if (viewRef === 'all') {
      for (const [parentRef, projection] of projectionMap) {
        const placement = this.allView.placements?.[parentRef];
        if (!placement) continue;
        projection.origin = [Number(placement.x ?? 0), Number(placement.y ?? 0)];
      }
      return;
    }

    const frame = this.workspaceFrames.get(viewRef);
    for (const instance of frame?.instances ?? []) {
      const projection = projectionMap.get(instance.parent_ref);
      if (!projection) continue;
      projection.origin = [
        Number(instance.placement?.x ?? 0),
        Number(instance.placement?.y ?? 0),
      ];
    }
  }

  switchView(viewRef) {
    if (viewRef !== 'all' && !this.workspaceFrames.has(viewRef)) return;
    if (this.activeViewRef === viewRef) return;

    this.persistActiveViewPlacements();
    this.activeViewRef = viewRef;
    this.parentSelection.clear();
    this.selected.clear();
    this.applyViewPlacements(viewRef);
    this.renderViewTabs();
    this.render();

    const label = viewRef === 'all'
      ? (this.workspaceManifest.all_view?.label ?? 'All')
      : (this.workspaceManifest.frames.find(frame => frame.id === viewRef)?.label ?? viewRef);
    this.setStatus(`view: ${label}`);
  }

  parentProjectionForRecord(record) {
    return this.projectionFor(record);
  }

  toggleAllParentSelection(record) {
    if (this.activeViewRef !== 'all') return false;
    const projection = this.parentProjectionForRecord(record);
    if (!projection) return false;

    if (this.parentSelection.has(projection.id)) this.parentSelection.delete(projection.id);
    else this.parentSelection.add(projection.id);

    this.selected.clear();
    this.render();
    this.setStatus(
      this.parentSelection.size
        ? `${this.parentSelection.size} Parent${this.parentSelection.size === 1 ? '' : 's'} selected · release Shift`
        : 'Parent selection cleared',
    );
    return true;
  }

  finishAllParentSelection() {
    if (this.activeViewRef !== 'all' || this.parentSelection.size < 2) {
      if (this.parentSelection.size) {
        this.parentSelection.clear();
        this.render();
      }
      return;
    }

    this.persistActiveViewPlacements();
    const refs = [...this.parentSelection];
    const result = SsvgPackageModel.createFrameForParentSet(
      this.workspaceManifest,
      this.workspaceFrames,
      refs,
    );

    this.parentSelection.clear();
    this.renderViewTabs();
    this.switchView(result.frame.id);
    this.setStatus(result.created ? `created Frame: ${result.frame.label}` : `opened Frame: ${result.frame.label}`);
  }

  projectionAutoAlignEnabled(projection) {
    const grammar = ProjectionRegistry.get(projection.type);
    if (!grammar.auto_align) return false;
    return projection.auto_align_enabled !== false;
  }

  updateAutoAlignButton() {
    if (!this.autoAlignButton) return;
    this.autoAlignButton.textContent = `Auto align: ${this.autoAlignEnabled ? 'ON' : 'OFF'}`;
    this.autoAlignButton.setAttribute('aria-pressed', String(this.autoAlignEnabled));
  }

  snapshotAutoAlignedGeometry() {
    for (const projection of this.document.projections) {
      if (!this.isProjectionVisible(projection.id)) continue;
      const grammar = ProjectionRegistry.get(projection.type);
      if (!grammar.auto_align) continue;
      for (const item of this.document.items.filter(candidate => candidate.projection_ref === projection.id)) {
        const rect = this.geometry.get(item.id);
        if (!rect) continue;
        item.x = rect.x;
        item.y = rect.y;
      }
    }
  }

  toggleAutoAlign() {
    if (this.autoAlignEnabled) {
      this.computeGeometry();
      this.snapshotAutoAlignedGeometry();
    }
    this.autoAlignEnabled = !this.autoAlignEnabled;
    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (grammar.auto_align) projection.auto_align_enabled = this.autoAlignEnabled;
    }
    this.updateAutoAlignButton();
    this.render();
    this.setStatus(`auto align ${this.autoAlignEnabled ? 'enabled' : 'disabled'}`);
  }

  installGlobalErrorCapture() {
    if (this.globalErrorHandlers) return;

    const onError = event => {
      this.captureError(
        event.error ?? new Error(event.message || 'window error'),
        'window.error',
        {
          filename: event.filename ?? null,
          lineno: event.lineno ?? null,
          colno: event.colno ?? null,
        },
      );
    };
    const onUnhandledRejection = event => {
      const reason = event.reason instanceof Error
        ? event.reason
        : new Error(typeof event.reason === 'string'
          ? event.reason
          : JSON.stringify(event.reason ?? null));
      this.captureError(reason, 'unhandledrejection');
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    this.globalErrorHandlers = { onError, onUnhandledRejection };
  }

  captureError(error, context = 'runtime', details = {}) {
    if (!this.diagnosticsEnabled) return null;
    const normalized = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
    const entry = {
      timestamp: new Date().toISOString(),
      context: String(context),
      message: normalized.message || String(normalized),
      stack: normalized.stack ?? null,
      details: structuredClone(details ?? {}),
    };
    this.errorLog.push(entry);
    // Keep the report bounded while preserving enough history for a useful diagnosis.
    if (this.errorLog.length > 200) this.errorLog.splice(0, this.errorLog.length - 200);
    this.updateErrorButton();
    return entry;
  }

  updateErrorButton() {
    if (!this.errorButton) return;
    const count = this.errorLog.length;
    this.errorButton.textContent = `Errors (${count})`;
    this.errorButton.classList.toggle('has-errors', count > 0);
  }

  formatErrorReport() {
    const lines = [
      'STRUCTURE ERROR REPORT',
      `generated: ${new Date().toISOString()}`,
      `url: ${window.location.href}`,
      `user_agent: ${navigator.userAgent}`,
      `error_count: ${this.errorLog.length}`,
      '',
    ];

    if (!this.errorLog.length) {
      lines.push('No captured errors.');
      return lines.join('\n');
    }

    this.errorLog.forEach((entry, index) => {
      lines.push(
        `[${index + 1}] ${entry.timestamp} ${entry.context}`,
        `message: ${entry.message}`,
      );
      const detailEntries = Object.entries(entry.details ?? {})
        .filter(([, value]) => value != null && value !== '');
      for (const [key, value] of detailEntries) lines.push(`${key}: ${value}`);
      if (entry.stack) lines.push('', entry.stack);
      lines.push('', '');
    });
    return lines.join('\n').trimEnd();
  }

  async copyText(text) {
    const value = String(text ?? '');
    try {
      await navigator.clipboard.writeText(value);
      this.setStatus('report copied to clipboard');
      return true;
    } catch {
      const fallback = document.createElement('textarea');
      fallback.value = value;
      fallback.setAttribute('readonly', '');
      fallback.style.position = 'fixed';
      fallback.style.left = '-10000px';
      document.body.append(fallback);
      fallback.select();
      const copied = document.execCommand?.('copy') === true;
      fallback.remove();
      this.setStatus(copied ? 'report copied to clipboard' : 'copy failed · select report manually');
      return copied;
    }
  }

  openTextReport(title, report) {
    const text = String(report ?? '');
    this.openContextMenu({
      id: 'diagnostic-report',
      kind: 'form',
      title,
      fields: [{
        id: 'report',
        label: 'Report',
        type: 'textarea',
        value: text,
        rows: 24,
      }],
      submitLabel: 'Copy report',
      cancelLabel: 'Close',
      onSubmit: values => {
        void this.copyText(values.report);
        return true;
      },
    });
  }

  openErrorReport() {
    this.openTextReport(
      `Structure errors (${this.errorLog.length})`,
      this.formatErrorReport(),
    );
  }

  isolatedProjectionSmokeTest(descriptor) {
    const host = document.createElement('div');
    host.className = 'ssvg-browser-test-host';
    host.setAttribute('aria-hidden', 'true');
    document.body.append(host);

    try {
      const testEditor = new SsvgEditor(host, { diagnostics: false });
      const projection = testEditor.addProjection(descriptor.id, { x: 0, y: 0 });
      if (!projection) throw new Error('addProjection returned null');
      if (!projection.root_ref) throw new Error('projection.root_ref missing');
      if (!SsvgModel.index(testEditor.document).has(projection.root_ref)) {
        throw new Error(`root_ref does not resolve: ${projection.root_ref}`);
      }

      testEditor.computeGeometry();
      testEditor.render();

      const renderedRecords = testEditor.world.querySelectorAll(
        '[data-item-ref],[data-box-ref]',
      ).length;
      if (renderedRecords < 1) {
        throw new Error('render produced no semantic elements');
      }

      return {
        id: descriptor.id,
        ok: true,
        rendered_records: renderedRecords,
      };
    } finally {
      host.remove();
    }
  }

  runBrowserTests() {
    const started = performance.now();
    const results = [];

    for (const descriptor of ProjectionRegistry.list()) {
      try {
        results.push(this.isolatedProjectionSmokeTest(descriptor));
      } catch (error) {
        this.captureError(error, `browser_test:${descriptor.id}`);
        results.push({
          id: descriptor.id,
          ok: false,
          message: error?.message ?? String(error),
          stack: error?.stack ?? null,
        });
      }
    }

    // One combined smoke test catches cross-projection render collisions.
    try {
      const host = document.createElement('div');
      host.className = 'ssvg-browser-test-host';
      host.setAttribute('aria-hidden', 'true');
      document.body.append(host);
      try {
        const testEditor = new SsvgEditor(host, { diagnostics: false });
        ProjectionRegistry.list().forEach((descriptor, index) => {
          testEditor.addProjection(descriptor.id, {
            x: (index % 3) * 520,
            y: Math.floor(index / 3) * 360,
          });
        });
        testEditor.computeGeometry();
        testEditor.render();
        if (testEditor.document.projections.length !== ProjectionRegistry.list().length) {
          throw new Error('combined workspace lost one or more projections');
        }
        results.push({
          id: 'combined_workspace',
          ok: true,
          rendered_records: testEditor.world.querySelectorAll(
            '[data-item-ref],[data-box-ref]',
          ).length,
        });
      } finally {
        host.remove();
      }
    } catch (error) {
      this.captureError(error, 'browser_test:combined_workspace');
      results.push({
        id: 'combined_workspace',
        ok: false,
        message: error?.message ?? String(error),
        stack: error?.stack ?? null,
      });
    }

    const passed = results.filter(result => result.ok).length;
    const failed = results.length - passed;
    const duration = Math.round(performance.now() - started);

    const lines = [
      'STRUCTURE BROWSER TEST REPORT',
      `generated: ${new Date().toISOString()}`,
      `url: ${window.location.href}`,
      `user_agent: ${navigator.userAgent}`,
      `result: ${failed === 0 ? 'PASS' : 'FAIL'}`,
      `passed: ${passed}`,
      `failed: ${failed}`,
      `duration_ms: ${duration}`,
      '',
    ];

    for (const result of results) {
      lines.push(
        `[${result.ok ? 'PASS' : 'FAIL'}] ${result.id}`
        + (result.rendered_records != null ? ` · rendered=${result.rendered_records}` : ''),
      );
      if (!result.ok) {
        lines.push(`message: ${result.message}`);
        if (result.stack) lines.push(result.stack);
      }
      lines.push('');
    }

    const report = lines.join('\n').trimEnd();
    this.openTextReport(
      `Browser tests · ${passed}/${results.length} passed`,
      report,
    );
    this.setStatus(
      failed === 0
        ? `browser tests passed · ${passed}/${results.length}`
        : `browser tests failed · ${failed} failure(s) · open Errors for details`,
    );
    return { passed, failed, results, report };
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  closePalette() {
    this.contextMenu?.close('cancel');
    this.palette = null;
  }

  openContextMenu(context) {
    if (!this.contextMenu) {
      this.contextMenu = document.createElement('webgui-context-menu');
      this.root.append(this.contextMenu);
    }
    this.palette = this.contextMenu;
    this.contextMenu.open({
      ...context,
      onClose: (reason, resolvedContext) => {
        this.palette = null;
        context.onClose?.(reason, resolvedContext);
      },
    });
    return this.contextMenu;
  }

  showPalette(clientX, clientY, title, choices, choose) {
    return this.openContextMenu({
      id: 'choices',
      kind: 'choices',
      title,
      position: { x: clientX, y: clientY },
      choices,
      onChoose: choice => choose(choice),
    });
  }

  addProjection(type, origin) {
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
      auto_align_enabled: descriptor.auto_align ? this.autoAlignEnabled : false,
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
    const rootRef = descriptor.seed(this.document, projection);
    projection.root_ref = rootRef ?? null;
    this.selected = new Set(rootRef ? [rootRef] : []);
    this.hoverAnchorId = null;
    this.render();
    this.renderViewTabs();
    this.setStatus(`added ${descriptor.label}`);
    return projection;
  }

  exportSsvg() {
    this.persistActiveViewPlacements();
    this.render();
    downloadCurrentWorkspacePackage({
      world: this.world,
      semantic: this.snapshot(),
      geometry: Object.fromEntries(this.geometry),
      manifest: this.workspaceManifest,
      frames: this.workspaceFrames,
      allView: this.allView,
      filename: 'structure.ssvg',
    });
    this.setStatus('exported structure.ssvg');
  }

  reset() {
    this.document = SsvgModel.createDocument();
    this.geometry = new Map();
    this.selected.clear();
    this.drag = null;
    this.reorderDrag = null;
    this.anchorDrag = null;
    this.linkEndpointDrag = null;
    this.childGroupDrag = null;
    this.selectedLinkRef = null;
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
    if (this.selected.size !== 1) return null;
    const ref = [...this.selected][0];
    return this.index().get(ref)?.record ?? null;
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
        ...(grammar.auto_align ? [{
          id: 'auto_align_enabled',
          label: 'Auto align',
          type: 'checkbox',
          value: projection.auto_align_enabled !== false,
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
          if (grammar.auto_align) projection.auto_align_enabled = values.auto_align_enabled === true;
          this.render();
          this.renderViewTabs();
          this.setStatus('projection settings updated');
          return true;
        } catch (error) {
          this.captureError(error, 'projection_settings');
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
    this.selected.clear();
    this.selectedLinkRef = null;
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
    return this.view.zoom < 0.65 ? 'entity' : 'property';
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
    const projection = this.projectionFor(record);
    return Boolean(projection && record?.parent_ref === projection.group_ref);
  }

  isBindable(record) {
    if (!record || record.role === 'cell') return false;
    return this.isTopLevelSemanticParent(record) || this.definitionFor(record)?.bindable === true;
  }

  anchorSides(record) {
    const sides = new Set(record.anchors ?? []);
    if (this.isBindable(record)) {
      for (const side of this.definitionFor(record)?.bind_sides ?? SsvgAnchors.SIDES) sides.add(side);
    }
    return [...sides];
  }

  anchorRule(record, side) {
    const semantic = this.definitionFor(record)?.anchor_rules?.[side] ?? null;
    const bind = this.isBindable(record)
      ? { bind: true, targeting: { minRadius: 4, maxRadius: 14, competitionScale: 0.4 } }
      : null;
    return semantic || bind ? { ...(bind ?? {}), ...(semantic ?? {}) } : null;
  }

  operationsFor(record) {
    return this.definitionFor(record)?.operations ?? {};
  }

  addControlFor(record) {
    return this.definitionFor(record)?.add_control ?? null;
  }

  visualRecord(record) {
    const rect = this.geometry.get(record.id);
    if (!rect) return record;
    return { ...record, ...rect };
  }

  computeGeometry() {
    const geometry = new Map();

    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);

      if (this.document.boxes.some(box => box.projection_ref === projection.id)) {
        for (const [ref, rect] of BoxLayout.layoutProjection(this.document, projection)) geometry.set(ref, rect);
      }

      if (grammar.auto_align && this.projectionAutoAlignEnabled(projection)) {
        for (const [ref, rect] of AutoAlignLayout.layoutProjection(this.document, projection, grammar)) geometry.set(ref, rect);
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
    // FloatType visual attachment is geometry-adaptive. The canonical Link does
    // not change; only projection attachment state follows the current positions.
    for (const projection of this.document.projections) {
      const grammar = ProjectionRegistry.get(projection.type);
      if (!grammar?.graph) continue;
      const linkType = SemanticCommands.graphLinkType(grammar);

      for (const link of this.document.links.filter(candidate =>
        candidate.projection_ref === projection.id
        && candidate.link_type === linkType
      )) {
        const source = this.index().get(link.source_ref)?.record ?? null;
        const target = this.index().get(link.target_ref)?.record ?? null;
        if (!source || !target) continue;
        const pair = SsvgAnchors.closestAnchorPair(this.visualRecord(source), this.visualRecord(target));
        if (link.source_anchor === pair.sourceSide && link.target_anchor === pair.targetSide) continue;

        if (link.canonical_owner_ref && link.canonical_property_ref) {
          CanonicalLinkAdapter.updateProjectionState(this.document, link.id, {
            source_anchor: pair.sourceSide,
            target_anchor: pair.targetSide,
          });
        } else {
          // Legacy package compatibility: projection-only state until adopted.
          link.source_anchor = pair.sourceSide;
          link.target_anchor = pair.targetSide;
        }
      }
    }
  }

  projectionBounds(projectionId) {
    const records = [
      ...this.document.boxes.filter(record => record.projection_ref === projectionId),
      ...this.document.items.filter(record => record.projection_ref === projectionId),
    ];
    const rects = records.map(record => this.geometry.get(record.id)).filter(Boolean);
    if (!rects.length) return { x: 0, y: 0, w: 0, h: 0 };
    const left = Math.min(...rects.map(rect => rect.x - rect.w / 2)) - 36;
    const right = Math.max(...rects.map(rect => rect.x + rect.w / 2)) + 36;
    const top = Math.min(...rects.map(rect => rect.y - rect.h / 2)) - 36;
    const bottom = Math.max(...rects.map(rect => rect.y + rect.h / 2)) + 36;
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  reorderOnlyParent(record) {
    if (!record?.parent_ref) return null;
    // Reference BOXes are projection selectors (for example Schema/Matrix
    // columns whose geometry is the union of member cells). They are not
    // authored reorder units and must never receive a drag handle.
    if (record.layout?.reference === true) return null;
    const parent = this.index().get(record.parent_ref)?.record;
    if (parent?.kind !== 'box') return null;
    return parent.layout?.movement === 'reorder_only' ? parent : null;
  }

  applyRefMap(refMap) {
    if (!(refMap instanceof Map) || !refMap.size) return;
    this.selected = new Set([...this.selected].map(ref => refMap.get(ref) ?? ref));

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
      if (result.row) this.selected = new Set([result.row.id]);
      this.render();
      return this.setStatus('row added');
    }

    if (record.kind === 'box' && record.role === 'matrix' && operationId === 'add_col') {
      const result = SemanticCommands.addMatrixColumn(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.column) this.selected = new Set([result.column.id]);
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
      if (result.field) this.selected = new Set([result.field.id]);
      this.render();
      return this.setStatus('field added');
    }

    if (record.kind === 'box' && record.role === 'timeline' && operationId === 'add_lane') {
      const result = SemanticCommands.addTimelineLane(this.document, grammar, record);
      this.applyRefMap(result.refMap);
      if (result.lane) this.selected = new Set([result.lane.id]);
      this.render();
      return this.setStatus('timeline line added');
    }

    throw new Error(`unsupported SSVG operation: ${record.kind}:${record.role ?? record.item_type}:${operationId}`);
  }

  createFromAddControl(parent, control, clientX, clientY, outputAnchor = 'right') {
    const types = Array.isArray(control?.add) ? control.add : [];
    if (!types.length) return;
    const grammar = this.grammarFor(parent);
    if (!grammar) return;

    const create = role => {
      if (parent.kind === 'box' && parent.role === 'lane') {
        const child = SemanticCommands.addTimelineItem(this.document, grammar, parent, role);
        this.selected = new Set([child.id]);
        this.render();
        return this.setStatus(`added ${role}`);
      }

      if (parent.kind === 'item' && grammar.graph) {
        const visual = this.visualRecord(parent);
        const [dx, dy] = sideOffset(visual, outputAnchor);
        const child = SemanticCommands.addGraphChild(
          this.document,
          grammar,
          parent,
          role,
          outputAnchor,
          { x: visual.x + dx, y: visual.y + dy },
        );
        this.selected = new Set([child.id]);
        this.render();
        return this.setStatus(`added ${role}`);
      }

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

  anchorCandidates({ sourceRef = null, sourceRule = null } = {}) {
    const source = sourceRef ? this.index().get(sourceRef)?.record : null;
    const result = [];

    for (const record of [...this.document.items, ...this.document.boxes]) {
      const visual = this.visualRecord(record);
      if (!visual || !this.geometry.has(record.id)) continue;

      // During an active drag, Schema row/property and VALUE are explicit
      // semantic hit targets. Their target_kind metadata chooses semantics;
      // geometry only locates the already-classified target on screen.
      if (source && record.role === 'field' && record.data?.semantic_targets) {
        result.push(...this.schemaSemanticTargetCandidates(source, sourceRule, record, visual));
        continue;
      }

      for (const side of this.anchorSides(record)) {
        const targetRule = this.anchorRule(record, side);
        if (!targetRule) continue;
        const mode = source ? this.bindingMode(source, record, sourceRule, targetRule, null) : null;
        if (source && (!mode || !this.isValidCandidate(source, record, sourceRule, targetRule, null))) continue;
        if (!sourceRule && !(targetRule.link === true || targetRule.bind === true || (Array.isArray(targetRule.add) && targetRule.add.length))) continue;

        const [x, y] = SsvgAnchors.anchorPoint(visual, side);
        const client = this.worldToClient(x, y);
        result.push({
          id: `${record.id}:${side}`,
          record_ref: record.id,
          side,
          mode,
          target_kind: null,
          world_x: x,
          world_y: y,
          x: client.x,
          y: client.y,
        });
      }
    }

    return result;
  }

  acquireAnchor(clientX, clientY, { sourceRef = null, sourceRule = null, targeting = null } = {}) {
    return DensityAdaptiveTargeting.acquire(
      { x: clientX, y: clientY },
      this.anchorCandidates({ sourceRef, sourceRule }),
      {
        minRadius: Number(targeting?.minRadius ?? 6),
        maxRadius: Number(targeting?.maxRadius ?? 30),
        competitionScale: Number(targeting?.competitionScale ?? 0.5),
      },
    );
  }

  addFromAnchor(record, side, clientX, clientY) {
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
    let value = record?.data ?? {};
    for (const part of String(path).split('.')) {
      if (value == null || typeof value !== 'object') return undefined;
      value = value[part];
    }
    return value;
  }

  setNodeDataValue(record, path, value) {
    if (!record.data || typeof record.data !== 'object') record.data = {};
    const parts = String(path).split('.');
    let target = record.data;
    for (const part of parts.slice(0, -1)) {
      if (!target[part] || typeof target[part] !== 'object' || Array.isArray(target[part])) {
        target[part] = {};
      }
      target = target[part];
    }
    target[parts.at(-1)] = value;
  }

  editorFieldValue(record, field) {
    const value = this.nodeDataValue(record, field.id);
    if (field.codec === 'number_list') {
      return Array.isArray(value) ? value.join(', ') : '';
    }
    return value ?? '';
  }

  decodeEditorField(field, rawValue) {
    if (field.codec === 'number_list') {
      const values = String(rawValue ?? '')
        .split(',')
        .map(value => value.trim())
        .filter(Boolean)
        .map(Number);
      if (values.some(value => !Number.isFinite(value))) throw new Error(`${field.label} requires comma-separated numbers`);
      return values;
    }
    if (field.type === 'number') {
      const value = Number(rawValue);
      if (!Number.isFinite(value)) throw new Error(`${field.label} must be numeric`);
      if (field.min != null && value < Number(field.min)) throw new Error(`${field.label} must be >= ${field.min}`);
      if (field.max != null && value > Number(field.max)) throw new Error(`${field.label} must be <= ${field.max}`);
      return value;
    }
    if (field.type === 'checkbox') return rawValue === true;
    return rawValue;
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
    const portSettings = record.item_type === 'decision' && projection
      ? FloatingPorts.settings(projection, record.id)
      : null;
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
          if (record.item_type === 'decision' && projection) {
            FloatingPorts.setSettings(projection, record.id, {
              orientation_mode: values.port_orientation_mode,
              angle_deg: values.port_angle_deg,
            });
          }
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
          this.captureError(error, 'node_editor');
          this.setStatus(error?.message ?? 'invalid node data');
          return false;
        }
      },
    });
  }

  runFlowSource(record) {
    const projection = this.projectionFor(record);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    if (!projection || projection.type !== 'flowchart' || !grammar?.graph) return null;

    const mode = record.data?.source?.mode ?? null;
    if (mode === 'toggle') record.data.source.current = record.data.source.current !== true;

    this.flowRuntimeState = FloatingGraphRuntime.createState();
    const trace = { nodes: new Set(), links: new Set(), state_writes: [] };
    const queue = [{
      node_ref: record.id,
      via_link_ref: null,
      token: null,
    }];
    let steps = 0;
    let lastStatus = 'idle';

    while (queue.length && steps < 128) {
      const current = queue.shift();
      const result = FloatingGraphRuntime.arrive(
        this.document,
        projection,
        grammar,
        this.flowRuntimeState,
        current.node_ref,
        {
          via_link_ref: current.via_link_ref,
          token: current.token,
        },
      );
      trace.nodes.add(current.node_ref);
      if (current.via_link_ref) trace.links.add(current.via_link_ref);
      for (const write of result.state_writes ?? []) {
        trace.state_writes.push(structuredClone(write));
        trace.links.add(write.link_ref);
      }
      lastStatus = result.status;
      steps += 1;

      if (result.status !== 'advanced') continue;
      for (const next of result.next ?? []) {
        queue.push({
          node_ref: next.node_ref,
          via_link_ref: next.link_ref,
          token: next.token ?? result.token ?? current.token,
        });
      }
    }

    if (steps >= 128) lastStatus = 'stopped_cycle_guard';
    this.flowTrace = trace;
    this.render();
    if (record.data?.source?.mode === 'button') {
      this.setStatus(
        trace.state_writes.length
          ? `button emitted → ${trace.state_writes.length} VALUE write(s)`
          : 'button emitted · no StateBind target',
      );
    } else {
      this.setStatus(
        `flow ${lastStatus} · ${trace.nodes.size} node(s) · ${trace.state_writes.length} VALUE write(s)`,
      );
    }
    return { status: lastStatus, trace };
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
            this.captureError(error, 'timeline_editor');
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
            this.captureError(error, 'schema_editor');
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
    const result = SsvgModel.duplicateItemTree(this.document, record.id);
    if (result.root) this.selected = new Set([result.root.id]);
    this.render();
  }

  deleteSelected() {
    if (this.selectedLinkRef) {
      CanonicalLinkAdapter.remove(this.document, this.selectedLinkRef);
      this.selectedLinkRef = null;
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
    this.selected.clear();
    this.hoverAnchorId = null;
    this.normalizePositionalRefs();
    this.render();
  }

  graphLinkGrammar(link) {
    if (!link?.projection_ref) return null;
    const projection = this.document.projections.find(candidate => candidate.id === link.projection_ref);
    if (!projection) return null;
    const grammar = ProjectionRegistry.get(projection.type);
    if (!grammar?.graph || grammar.graph.topology_link_type !== link.link_type) return null;
    return { projection, grammar };
  }

  linkEndpointCandidates(drag) {
    const link = this.document.links.find(candidate => candidate.id === drag.link_ref);
    const context = this.graphLinkGrammar(link);
    if (!link || !context) return [];

    const result = [];
    for (const record of this.document.items.filter(item => item.projection_ref === link.projection_ref)) {
      const visual = this.visualRecord(record);
      if (!visual || !this.geometry.has(record.id)) continue;

      for (const side of this.anchorSides(record)) {
        const patch = drag.endpoint === 'source'
          ? {
              source_ref: record.id,
              source_anchor: side,
              output_anchor: side,
            }
          : {
              target_ref: record.id,
              target_anchor: side,
              output_anchor: link.source_anchor ?? 'right',
            };

        if (!SemanticCommands.canRewireGraphLink(
          this.document,
          context.grammar,
          link.id,
          patch,
        )) continue;

        const [x, y] = SsvgAnchors.anchorPoint(visual, side);
        const client = this.worldToClient(x, y);
        result.push({
          id: `${record.id}:${side}`,
          record_ref: record.id,
          side,
          world_x: x,
          world_y: y,
          x: client.x,
          y: client.y,
        });
      }
    }
    return result;
  }

  acquireLinkEndpoint(clientX, clientY, drag) {
    return DensityAdaptiveTargeting.acquire(
      { x: clientX, y: clientY },
      this.linkEndpointCandidates(drag),
      {
        minRadius: 6,
        maxRadius: 30,
        competitionScale: 0.5,
      },
    );
  }

  beginLinkEndpointDrag(link, endpoint, event) {
    const context = this.graphLinkGrammar(link);
    if (!context || !['source', 'target'].includes(endpoint)) return;

    event.preventDefault();
    event.stopPropagation();
    this.closePalette();
    this.selected.clear();
    this.selectedLinkRef = link.id;

    this.linkEndpointDrag = {
      link_ref: link.id,
      endpoint,
      start_client_x: event.clientX,
      start_client_y: event.clientY,
      client_x: event.clientX,
      client_y: event.clientY,
      pointer: this.clientToWorld(event.clientX, event.clientY),
      started: false,
      target: null,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    this.render();
  }

  updateLinkEndpointDrag(event) {
    const drag = this.linkEndpointDrag;
    if (!drag) return;

    if (!drag.started) {
      const dx = event.clientX - drag.start_client_x;
      const dy = event.clientY - drag.start_client_y;
      if (Math.hypot(dx, dy) < 4) return;
      drag.started = true;
    }

    drag.client_x = event.clientX;
    drag.client_y = event.clientY;
    drag.pointer = this.clientToWorld(event.clientX, event.clientY);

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
            output_anchor: link.source_anchor ?? 'right',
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
        this.captureError(error, 'link_rewire');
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

    this.selectedLinkRef = null;
    this.anchorDrag = {
      source_ref: record.id,
      source_side: side,
      start_client_x: event.clientX,
      start_client_y: event.clientY,
      client_x: event.clientX,
      client_y: event.clientY,
      started: false,
      pointer: this.clientToWorld(event.clientX, event.clientY),
      target: null,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  updateAnchorDrag(event) {
    const drag = this.anchorDrag;
    if (!drag) return;

    if (!drag.started) {
      const dx = event.clientX - drag.start_client_x;
      const dy = event.clientY - drag.start_client_y;
      if (Math.hypot(dx, dy) < 4) return;
      drag.started = true;
      this.closePalette();
      this.selected = new Set([drag.source_ref]);
    }

    drag.client_x = event.clientX;
    drag.client_y = event.clientY;
    drag.pointer = this.clientToWorld(event.clientX, event.clientY);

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
    this.selected = new Set([child.id]);
    return child;
  }

  createCrossParentLink(source, target, linkType) {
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

  finishAnchorDrag() {
    const drag = this.anchorDrag;
    if (!drag) return;

    if (!drag.started) {
      this.anchorDrag = null;
      return;
    }

    const source = this.index().get(drag.source_ref)?.record;
    const rule = source ? this.anchorRule(source, drag.source_side) : null;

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
            this.selected = new Set([target.id]);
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
          this.selected = new Set([source.id]);
          this.setStatus('StateBind created');
        }
      } else if (target && drag.target.mode === 'matrix_axis_bind') {
        const sourceAxis = this.matrixAxisRecord(source);
        const targetAxis = this.matrixAxisRecord(target);
        const axis = sourceAxis ?? targetAxis;
        const endpointRecord = sourceAxis ? target : source;
        try {
          SemanticCommands.bindMatrixAxis(this.document, axis, endpointRecord);
          this.selected = new Set([axis.id]);
          this.setStatus(`Matrix ${axis.role} bound to canonical endpoint`);
        } catch (error) {
          this.captureError(error, 'matrix_axis_binding');
          this.setStatus(error?.message ?? 'Matrix axis binding rejected');
        }
      } else if (target && drag.target.mode === 'cross_parent') {
        this.chooseCrossParentLinkType(source, target, drag.client_x, drag.client_y);
      }
    } else if (source && rule?.drag_empty_create) {
      const types = Array.isArray(rule.drag_empty_create) ? rule.drag_empty_create : [rule.drag_empty_create];

      const create = childType => {
        this.createGraphNodeAt(
          source,
          childType,
          drag.pointer.x,
          drag.pointer.y,
          drag.source_side,
        );
        this.setStatus(`added ${childType}`);
        this.render();
      };

      if (types.length === 1) {
        create(types[0]);
      } else {
        this.showPalette(
          drag.client_x,
          drag.client_y,
          rule.drag_empty_title ?? 'Add',
          types.map(type => ({ id: type, label: type })),
          choice => create(choice.id),
        );
      }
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

    if (!drag.started) {
      const dx = event.clientX - drag.start_client_x;
      const dy = event.clientY - drag.start_client_y;
      if (Math.hypot(dx, dy) < 4) return;
      drag.started = true;
      this.closePalette();
      this.selected = new Set([drag.ref]);
    }

    const projection = this.document.projections.find(candidate => candidate.id === drag.projection_ref);
    const grammar = projection ? ProjectionRegistry.get(projection.type) : null;
    if (!projection || !grammar) return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    AutoAlignDrag.update(
      this.document,
      projection,
      grammar,
      drag.ref,
      point,
      this.geometry,
    );
    this.render();
  }

  finishAutoAlignChildDrag() {
    if (this.drag?.mode !== 'auto_align_child') return;
    this.drag = null;
  }

  beginReorderDrag(record, event) {
    const parent = this.reorderOnlyParent(record);
    if (!parent) return;
    event.preventDefault();
    event.stopPropagation();
    this.closePalette();
    this.selected = new Set([record.id]);
    this.reorderDrag = { ref: record.id, parent_ref: parent.id };
    this.canvas.setPointerCapture(event.pointerId);
    this.render();
  }

  updateReorderDrag(event) {
    const drag = this.reorderDrag;
    if (!drag) return;

    const map = this.index();
    const parent = map.get(drag.parent_ref)?.record;
    const record = map.get(drag.ref)?.record;
    if (!parent || !record) return;

    const point = this.clientToWorld(event.clientX, event.clientY);
    const axis = parent.layout?.direction === 'row' ? 'x' : 'y';
    const siblings = SsvgModel.childrenOf(this.document, parent.id)
      .map(ref => map.get(ref)?.record)
      .filter(candidate => candidate?.kind === record.kind && candidate.id !== record.id)
      .filter(candidate => !candidate.layout?.reference);

    let targetIndex = siblings.length;
    for (let i = 0; i < siblings.length; i += 1) {
      const rect = this.geometry.get(siblings[i].id);
      if (!rect) continue;
      const midpoint = axis === 'x' ? rect.x : rect.y;
      const value = axis === 'x' ? point.x : point.y;
      if (value < midpoint) {
        targetIndex = i;
        break;
      }
    }

    if (record.kind === 'box') SsvgModel.reorderBox(this.document, record.id, targetIndex);
    else SsvgModel.reorderItem(this.document, record.id, targetIndex);

    let refMap = new Map();
    if (parent.role === 'matrix' && record.role === 'row') {
      refMap = SsvgModel.reindexMatrix(this.document, parent.id);
    } else if (parent.role === 'table' && record.role === 'row') {
      refMap = SsvgModel.reindexSingleColumnTable(this.document, parent.id);
    } else if (parent.role === 'timeline' && record.role === 'lane') {
      refMap = SsvgModel.reindexLinearBoxes(this.document, parent.id, { role: 'lane', prefix: 'r' });
    }

    this.applyRefMap(refMap);
    this.render();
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

    this.selected = new Set([candidates[0].node_ref]);
    this.refreshSelectionVisual();
    this.setStatus(`graph ${direction}`);
    return true;
  }

  childGroupsForProjection(projection, grammar) {
    if (!grammar?.graph || !this.projectionAutoAlignEnabled(projection)) return [];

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

        const memberRects = [...subtreeRefs]
          .map(ref => this.geometry.get(ref))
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

        let handleBaseX = groupCenterX;
        let handleBaseY = groupCenterY;
        if (side === 'right') handleBaseX = (parentBounds.right + groupBounds.left) / 2;
        if (side === 'left') handleBaseX = (parentBounds.left + groupBounds.right) / 2;
        if (side === 'bottom') handleBaseY = (parentBounds.bottom + groupBounds.top) / 2;
        if (side === 'top') handleBaseY = (parentBounds.top + groupBounds.bottom) / 2;

        // Keep the group handle close to the actual group envelope but not
        // directly on the Link hit path. The handle represents the complete
        // child subtree group, not merely the immediate-child centroid.
        const perpendicularOffset = 16;
        groups.push({
          parent_ref: parentRef,
          side,
          child_refs: members.map(child => child.id),
          subtree_refs: [...subtreeRefs],
          handle_x: handleBaseX + (side === 'top' || side === 'bottom' ? perpendicularOffset : 0),
          handle_y: handleBaseY + (side === 'left' || side === 'right' ? -perpendicularOffset : 0),
        });
      }
    }
    return groups;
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
        {
          id: 'connector_type',
          label: 'Connector',
          type: 'select',
          value: current.connector_type,
          options: [
            { value: 'curved', label: 'Curved' },
            { value: 'angular', label: 'Angular' },
          ],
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
              connector_type: values.connector_type,
            },
          );
          this.render();
          const label = modes.find(mode => mode.value === values.layout_mode)?.label ?? values.layout_mode;
          this.setStatus(`group ${groupState.side}: ${label}`);
          return true;
        } catch (error) {
          this.captureError(error, 'child_group_settings');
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
    this.selected.clear();
    this.selectedLinkRef = null;
    this.childGroupDrag = {
      projection_ref: projection.id,
      grammar_id: grammar.id,
      parent_ref: groupState.parent_ref,
      side: groupState.side,
      context,
      start_world_x: point.x,
      start_world_y: point.y,
      start_client_x: event.clientX,
      start_client_y: event.clientY,
      started: false,
    };
    // Do not capture the pointer to the canvas here. Child-group drag is
    // already tracked on window, and canvas capture retargets the click/dblclick
    // sequence away from the handle (opening the canvas "New Parent" menu instead).
  }

  updateChildGroupDrag(event) {
    const drag = this.childGroupDrag;
    if (!drag) return;

    if (!drag.started) {
      const dx = event.clientX - drag.start_client_x;
      const dy = event.clientY - drag.start_client_y;
      if (Math.hypot(dx, dy) < 4) return;
      drag.started = true;
    }

    const projection = this.document.projections.find(candidate => candidate.id === drag.projection_ref);
    if (!projection) return;
    const point = this.clientToWorld(event.clientX, event.clientY);
    AutoAlignDrag.updateChildGroup(
      projection,
      drag.context,
      {
        x: point.x - drag.start_world_x,
        y: point.y - drag.start_world_y,
      },
    );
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
    this.canvas.addEventListener('dblclick', event => {
      if (event.target !== this.canvas) return;
      event.preventDefault();
      if (this.activeViewRef !== 'all') {
        this.setStatus('New Parents are created in All');
        return;
      }
      const origin = this.clientToWorld(event.clientX, event.clientY);
      this.showPalette(
        event.clientX,
        event.clientY,
        'New Parent',
        ProjectionRegistry.list().map(projection => ({ id: projection.id, label: projection.label })),
        choice => this.addProjection(choice.id, origin),
      );
    });

    this.canvas.addEventListener('wheel', event => {
      event.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const before = this.clientToWorld(event.clientX, event.clientY);
      const factor = Math.exp(-event.deltaY * 0.0012);
      this.view.zoom = Math.max(0.2, Math.min(4, this.view.zoom * factor));
      const afterScreenX = before.x * this.view.zoom + this.view.x;
      const afterScreenY = before.y * this.view.zoom + this.view.y;
      this.view.x += event.clientX - rect.left - afterScreenX;
      this.view.y += event.clientY - rect.top - afterScreenY;
      this.render();
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', event => {
      if (
        event.target.closest?.('.ssvg-item')
        || event.target.closest?.('.ssvg-box')
        || event.target.closest?.('.ssvg-anchor')
        || event.target.closest?.('.ssvg-link-hit')
        || event.target.closest?.('.ssvg-link-endpoint')
        || event.target.closest?.('.ssvg-child-group-handle')
        || event.target.closest?.('.ssvg-projection-label')
      ) return;
      this.closePalette();
      this.panDrag = { x: event.clientX, y: event.clientY, startX: this.view.x, startY: this.view.y };
      this.canvas.setPointerCapture(event.pointerId);
      if (!event.ctrlKey && !event.shiftKey) {
        this.selected.clear();
        this.selectedLinkRef = null;
      }
      this.hoverAnchorId = null;
      this.render();
    });

    this.canvas.addEventListener('pointermove', event => {
      if (this.childGroupDrag || this.drag?.mode === 'auto_align_child') {
        // These gestures are tracked at window scope because render() replaces
        // their SVG subtrees during the gesture.
        return;
      } else if (this.linkEndpointDrag) {
        this.updateLinkEndpointDrag(event);
      } else if (this.anchorDrag) {
        this.updateAnchorDrag(event);
      } else if (this.reorderDrag) {
        this.updateReorderDrag(event);
      } else if (this.drag) {
        if (!this.drag.started) {
          const dx = event.clientX - this.drag.start_client_x;
          const dy = event.clientY - this.drag.start_client_y;
          if (Math.hypot(dx, dy) < 4) return;
          this.drag.started = true;
          this.closePalette();
          this.selected = new Set([this.drag.ref]);
        }

        const point = this.clientToWorld(event.clientX, event.clientY);
        if (this.drag.mode === 'projection') {
          const projection = this.document.projections.find(candidate => candidate.id === this.drag.projection_ref);
          if (projection) {
            projection.origin = [
              this.drag.start_origin_x + point.x - this.drag.start_world_x,
              this.drag.start_origin_y + point.y - this.drag.start_world_y,
            ];
          }
        } else {
          SsvgModel.moveItem(this.document, this.drag.ref, point.x - this.drag.dx, point.y - this.drag.dy);
        }
        this.render();
      } else if (this.panDrag) {
        this.view.x = this.panDrag.startX + event.clientX - this.panDrag.x;
        this.view.y = this.panDrag.startY + event.clientY - this.panDrag.y;
        this.render();
      } else {
        this.updatePassiveAnchorHover(event);
      }
    });

    const end = () => {
      if (this.linkEndpointDrag) this.finishLinkEndpointDrag();
      if (this.anchorDrag) this.finishAnchorDrag();
      if (this.drag?.mode === 'projection') this.persistActiveViewPlacements();
      this.drag = null;
      this.reorderDrag = null;
      this.panDrag = null;
    };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);

    // Child-group handles are re-rendered while they move. Track this gesture
    // outside the replaceable SVG subtree so pointer capture/retargeting cannot
    // silently terminate the drag.
    window.addEventListener('pointermove', event => {
      if (this.childGroupDrag) this.updateChildGroupDrag(event);
      else if (this.drag?.mode === 'auto_align_child') this.updateAutoAlignChildDrag(event);
    });
    const finishWindowReplaceableDrag = () => {
      if (this.childGroupDrag) this.finishChildGroupDrag();
      if (this.drag?.mode === 'auto_align_child') this.finishAutoAlignChildDrag();
    };
    window.addEventListener('pointerup', finishWindowReplaceableDrag);
    window.addEventListener('pointercancel', finishWindowReplaceableDrag);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.anchorDrag && !this.linkEndpointDrag && !this.childGroupDrag) {
        this.hoverAnchorId = null;
        this.render();
      }
    });

    this.canvas.addEventListener('keydown', event => {
      const directionByKey = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'top',
        ArrowDown: 'bottom',
      };
      const direction = directionByKey[event.key];
      if (direction && this.navigateSelected(direction)) {
        event.preventDefault();
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        this.deleteSelected();
        return;
      }
      if ((event.key === 'd' || event.key === 'D') && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        this.duplicateSelected();
      }
    });
    window.addEventListener('keyup', event => {
      if (event.key === 'Shift') this.finishAllParentSelection();
    });
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.view.x) / this.view.zoom,
      y: (clientY - rect.top - this.view.y) / this.view.zoom,
    };
  }

  worldToClient(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + this.view.x + x * this.view.zoom,
      y: rect.top + this.view.y + y * this.view.zoom,
    };
  }

  linkPath(source, target, sourceSide = null, targetSide = null) {
    const [sx, sy] = source;
    const [tx, ty] = target;
    const distance = Math.max(40, Math.hypot(tx - sx, ty - sy) * 0.35);
    const direction = side => {
      if (side === 'left') return [-1, 0];
      if (side === 'right') return [1, 0];
      if (side === 'top') return [0, -1];
      if (side === 'bottom') return [0, 1];
      return null;
    };
    const sourceDirection = direction(sourceSide);
    const targetDirection = direction(targetSide);

    if (sourceDirection && targetDirection) {
      const c1x = sx + sourceDirection[0] * distance;
      const c1y = sy + sourceDirection[1] * distance;
      const c2x = tx + targetDirection[0] * distance;
      const c2y = ty + targetDirection[1] * distance;
      return `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;
    }

    const bend = Math.max(40, Math.abs(tx - sx) * 0.45);
    const sign = Math.sign(tx - sx || 1);
    return `M ${sx} ${sy} C ${sx + sign * bend} ${sy}, ${tx - sign * bend} ${ty}, ${tx} ${ty}`;
  }

  orthogonalLinkPath(source, target, sourceSide = null, targetSide = null) {
    const [sx, sy] = source;
    const [tx, ty] = target;
    const vector = side => {
      if (side === 'left') return [-1, 0];
      if (side === 'right') return [1, 0];
      if (side === 'top') return [0, -1];
      if (side === 'bottom') return [0, 1];
      return [0, 0];
    };
    const [sdx, sdy] = vector(sourceSide);
    const [tdx, tdy] = vector(targetSide);
    const sourceHorizontal = Math.abs(sdx) === 1;
    const targetHorizontal = Math.abs(tdx) === 1;

    // Facing stubs must fit inside the available gap. Fixed 26px stubs crossed
    // each other on short links and produced visible backtracking.
    let sourceStub = 26;
    let targetStub = 26;
    if (sourceHorizontal && targetHorizontal && sdx === -tdx && sdx !== 0) {
      const towardTarget = Math.sign(tx - sx || sdx) === sdx;
      if (towardTarget) {
        const fitted = Math.max(0, Math.abs(tx - sx) / 2 - 1);
        sourceStub = Math.min(sourceStub, fitted);
        targetStub = Math.min(targetStub, fitted);
      }
    } else if (!sourceHorizontal && !targetHorizontal && sdy === -tdy && sdy !== 0) {
      const towardTarget = Math.sign(ty - sy || sdy) === sdy;
      if (towardTarget) {
        const fitted = Math.max(0, Math.abs(ty - sy) / 2 - 1);
        sourceStub = Math.min(sourceStub, fitted);
        targetStub = Math.min(targetStub, fitted);
      }
    }

    const s1 = [sx + sdx * sourceStub, sy + sdy * sourceStub];
    const t1 = [tx + tdx * targetStub, ty + tdy * targetStub];

    const points = [[sx, sy], s1];

    if (sourceHorizontal && targetHorizontal) {
      const midX = (s1[0] + t1[0]) / 2;
      points.push([midX, s1[1]], [midX, t1[1]]);
    } else if (!sourceHorizontal && !targetHorizontal) {
      const midY = (s1[1] + t1[1]) / 2;
      points.push([s1[0], midY], [t1[0], midY]);
    } else if (sourceHorizontal) {
      points.push([t1[0], s1[1]]);
    } else {
      points.push([s1[0], t1[1]]);
    }

    points.push(t1, [tx, ty]);

    const deduped = points.filter((point, index, list) =>
      index === 0 || point[0] !== list[index - 1][0] || point[1] !== list[index - 1][1]
    );
    return deduped.map((point, index) =>
      `${index === 0 ? 'M' : 'L'} ${point[0]} ${point[1]}`
    ).join(' ');
  }

  openFlowLinkEditor(link, recordMap) {
    const source = recordMap.get(link.source_ref);
    const projection = source ? this.projectionFor(source) : null;
    if (!source || projection?.type !== 'flowchart') return;

    const canonical = CanonicalLinkAdapter.canonicalLink(this.document, link.id);
    if (!canonical) return this.setStatus('canonical flow Link does not resolve');
    const properties = canonical.property.value?.properties ?? {};
    const condition = properties.condition ?? null;
    const decisionSource = source.item_type === 'decision';
    const isDefault = condition?.default === true;

    return this.openContextMenu({
      id: 'flow-link',
      kind: 'form',
      title: decisionSource ? 'Decision branch' : 'Flow link',
      data: { link_ref: link.id },
      fields: [
        { id: 'label', label: 'Label', type: 'text', value: properties.label ?? link.label ?? '' },
        ...(decisionSource ? [
          {
            id: 'branch_name',
            label: 'Branch name',
            type: 'text',
            value: properties.branch_name ?? '',
          },
          {
            id: 'predicate',
            label: 'Predicate AST (JSON)',
            type: 'textarea',
            value: !condition || isDefault ? '' : JSON.stringify(condition, null, 2),
            rows: 8,
            enabledWhen: values => values.is_default !== true,
          },
          {
            id: 'is_default',
            label: 'ELSE / default',
            type: 'checkbox',
            value: isDefault,
          },
        ] : []),
      ],
      submitLabel: 'Save',
      onSubmit: values => {
        try {
          if (decisionSource) {
            const isDefaultBranch = values.is_default === true;
            const predicateSource = String(values.predicate ?? '').trim();
            const predicate = isDefaultBranch
              ? null
              : JSON.parse(predicateSource || '{}');
            SemanticCommands.setDecisionBranch(
              this.document,
              source,
              link.id,
              {
                name: values.branch_name,
                condition: predicate,
                is_default: isDefaultBranch,
              },
            );
            CanonicalLinkAdapter.updateCanonicalProperties(this.document, link.id, {
              label: String(values.label ?? ''),
            });
          } else {
            CanonicalLinkAdapter.updateCanonicalProperties(this.document, link.id, {
              label: String(values.label ?? ''),
            });
          }
          this.render();
          this.setStatus(decisionSource ? 'decision branch updated' : 'flow Link updated');
          return true;
        } catch (error) {
          this.captureError(error, 'flow_link_editor');
          this.setStatus(error?.message ?? 'invalid flow Link');
          return false;
        }
      },
    });
  }

  renderLink(link, recordMap) {
    const source = recordMap.get(link.source_ref);
    const target = recordMap.get(link.target_ref);
    if (!source || !target) return null;

    const sourceVisual = this.visualRecord(source);
    const targetVisual = this.visualRecord(target);
    const fallbackPair = link.source_anchor && link.target_anchor
      ? {
          sourceSide: link.source_anchor,
          targetSide: link.target_anchor,
          source: SsvgAnchors.anchorPoint(sourceVisual, link.source_anchor),
          target: SsvgAnchors.anchorPoint(targetVisual, link.target_anchor),
        }
      : SsvgAnchors.closestAnchorPair(sourceVisual, targetVisual);

    const crossProjection = source.projection_ref !== target.projection_ref;
    const sourceProjection = this.projectionFor(source);
    const targetProjection = this.projectionFor(target);
    const flowchartFlow = !crossProjection
      && link.link_type === 'flow'
      && sourceProjection?.type === 'flowchart'
      && targetProjection?.type === 'flowchart';
    const flowGrammar = flowchartFlow ? ProjectionRegistry.get('flowchart') : null;
    const pair = flowchartFlow
      ? FloatingPorts.linkEndpointPair(
          this.document,
          sourceProjection,
          flowGrammar,
          link,
          sourceVisual,
          targetVisual,
          this.geometry,
          fallbackPair,
        )
      : fallbackPair;
    const flowchartState = !crossProjection
      && link.link_type === 'state_bind'
      && sourceProjection?.type === 'flowchart'
      && targetProjection?.type === 'flowchart';

    // Connector geometry is shared FloatType projection state. Both Mindmap and
    // Flowchart default to curved; a child group may explicitly opt into angular.
    const groupSide = AutoAlignGraph.normalizeOutputAnchor(
      target.output_anchor ?? link.source_anchor ?? pair.sourceSide ?? 'right'
    );
    const connectorType = !crossProjection && sourceProjection
      ? AutoAlignGraph.childGroupSettings(sourceProjection, source.id, groupSide).connector_type
      : 'curved';
    const angularConnector = connectorType === 'angular';

    const linkStyle = SsvgModel.linkType(link.link_type);
    const pathData = angularConnector
      ? this.orthogonalLinkPath(pair.source, pair.target, pair.sourceSide, pair.targetSide)
      : this.linkPath(pair.source, pair.target, pair.sourceSide, pair.targetSide);

    const group = svg('g', {
      class: `ssvg-link-group${flowchartFlow ? ' ssvg-link-flowchart' : ''}${flowchartState ? ' ssvg-link-state' : ''}${angularConnector ? ' ssvg-link-angular' : ''}${crossProjection ? ' ssvg-link-cross-projection' : ''}${link.aggregate ? ' ssvg-link-aggregate' : ''}${this.selectedLinkRef === link.id ? ' selected' : ''}${this.flowTrace?.links?.has(link.id) ? ' ssvg-flow-active' : ''}`,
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
        'marker-end': flowchartFlow || flowchartState ? 'url(#ssvg-flow-arrow)' : '',
        'data-source-anchor': pair.sourceSide ?? '',
        'data-target-anchor': pair.targetSide ?? '',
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
      this.selected.clear();
      if (link.aggregate) {
        this.selectedLinkRef = null;
        this.setStatus('Entity-level relation is aggregated · zoom in to edit exact Links');
      } else {
        this.selectedLinkRef = link.id;
      }
      this.render();
    });
    hit.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      if (link.aggregate) return;
      this.selected.clear();
      this.selectedLinkRef = link.id;
      this.openFlowLinkEditor(link, recordMap);
    });
    group.append(hit);

    if (!link.aggregate && this.graphLinkGrammar(link)) {
      for (const [endpoint, point] of [['source', pair.source], ['target', pair.target]]) {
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
    const [x, y] = SsvgAnchors.anchorPoint(local, side);
    const anchor = svg('g', {
      class: `ssvg-anchor${hovered ? ' hovered' : ''}`,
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
    for (const [operationId, operation] of Object.entries(this.operationsFor(record))) {
      const control = operation?.control;
      if (!control) continue;

      let cx = rect.w / 2 - 15;
      let cy = rect.h / 2 - 12;
      if (control.position === 'top-right') cy = -rect.h / 2 + 12;
      if (control.position === 'bottom-left') cx = -rect.w / 2 + 15;
      if (control.position === 'top-left') {
        cx = -rect.w / 2 + 15;
        cy = -rect.h / 2 + 12;
      }

      const op = svg('g', {
        class: 'ssvg-operation-control',
        'data-operation': operationId,
        'data-record-ref': record.id,
        transform: `translate(${cx} ${cy})`,
      });
      op.append(svg('rect', { class: 'ssvg-operation-control-bg', x: -12, y: -9, width: 24, height: 18, rx: 7, ry: 7 }));
      const label = svg('text', { class: 'ssvg-operation-control-label', x: 0, y: 1 });
      label.textContent = control.label ?? operationId;
      op.append(label);
      op.addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
      });
      op.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        this.executeOperation(record, operationId);
      });
      group.append(op);
    }
  }

  renderAddControl(group, record, rect) {
    const control = this.addControlFor(record);
    if (!control) return;

    const cx = rect.w / 2 - 10;
    const cy = rect.h / 2 - 10;
    const plus = svg('g', {
      class: 'ssvg-add-control',
      'data-record-ref': record.id,
      transform: `translate(${cx} ${cy})`,
    });
    plus.append(
      svg('circle', { class: 'ssvg-add-control-bg', cx: 0, cy: 0, r: 9 }),
      svg('path', { class: 'ssvg-add-control-mark', d: 'M -4 0 H 4 M 0 -4 V 4' }),
    );
    plus.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
    });
    plus.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      this.createFromAddControl(record, control, event.clientX, event.clientY);
    });
    group.append(plus);
  }

  renderReorderHandle(group, record, rect) {
    if (!this.reorderOnlyParent(record)) return;
    const handle = svg('g', {
      class: 'ssvg-reorder-handle',
      'data-record-ref': record.id,
    });
    const hitWidth = 16;
    const visualWidth = 10;
    const visualHeight = Math.max(16, Math.min(22, rect.h - 8));
    const left = -rect.w / 2;
    const centerX = left + hitWidth / 2;

    // Keep the hit target comfortably large, but render a shorter visual pill
    // so adjacent zero-gap rows remain visibly separate reorder handles.
    handle.append(svg('rect', {
      class: 'ssvg-reorder-handle-hit',
      x: left,
      y: -rect.h / 2,
      width: hitWidth,
      height: rect.h,
    }));
    handle.append(svg('rect', {
      class: 'ssvg-reorder-handle-bg',
      x: centerX - visualWidth / 2,
      y: -visualHeight / 2,
      width: visualWidth,
      height: visualHeight,
      rx: 4,
      ry: 4,
    }));
    for (const offset of [-3, 0, 3]) {
      handle.append(svg('circle', {
        class: 'ssvg-reorder-handle-dot',
        cx: centerX,
        cy: offset,
        r: 1,
      }));
    }
    handle.addEventListener('pointerdown', event => this.beginReorderDrag(record, event));
    group.append(handle);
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

      if (event.shiftKey && this.activeViewRef === 'all') {
        this.toggleAllParentSelection(record);
        return;
      }

      if (
        record.kind === 'item'
        && this.projectionFor(record)?.type === 'flowchart'
        && (this.definitionFor(record)?.behavior ?? record.data?.behavior) === 'state_source'
      ) {
        this.selectedLinkRef = null;
        this.selected = new Set([record.id]);
        this.runFlowSource(record);
        return;
      }

      if (record.kind === 'box' && record.role === 'cell' && this.matrixCellIsSelectable(record)) {
        const toggled = SemanticCommands.toggleMatrixCell(
          this.document,
          record.id,
          this.matrixLinkTypeForRecord(record),
        );
        this.selected = new Set([record.id]);
        this.render();
        this.setStatus(toggled.value ? 'canonical Link exists' : 'canonical Link removed');
        return;
      }
      this.selectedLinkRef = null;
      if (event.ctrlKey || event.shiftKey) {
        if (this.selected.has(record.id)) this.selected.delete(record.id);
        else this.selected.add(record.id);
      } else {
        this.selected = new Set([record.id]);
      }
      this.refreshSelectionVisual();
    });

    group.addEventListener('dblclick', event => {
      if (event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control')) return;
      event.preventDefault();
      event.stopPropagation();

      const definition = this.definitionFor(record);
      if (record.kind === 'box' && definition?.defaults?.layout?.label_position === 'outside' && !event.target.closest?.('.ssvg-box-label') && !this.isMasterNode(record)) return;

      this.selected = new Set([record.id]);
      this.refreshSelectionVisual();

      if (this.isMasterNode(record)) {
        const projection = this.projectionFor(record);
        if (projection) this.openProjectionSettings(projection);
        return;
      }
      this.editSelected();
    });

    group.addEventListener('pointerdown', event => {
      if (event.shiftKey && this.activeViewRef === 'all') {
        event.stopPropagation();
        return;
      }
      if (event.button !== 0 || event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-reorder-handle') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control')) return;
      event.stopPropagation();

      if (this.reorderOnlyParent(record)) return;

      const point = this.clientToWorld(event.clientX, event.clientY);
      const projection = this.projectionFor(record);
      const grammar = projection ? ProjectionRegistry.get(projection.type) : null;

      if (projection && this.isMasterNode(record)) {
        this.drag = {
          mode: 'projection',
          ref: record.id,
          projection_ref: projection.id,
          start_origin_x: projection.origin?.[0] ?? 0,
          start_origin_y: projection.origin?.[1] ?? 0,
          start_world_x: point.x,
          start_world_y: point.y,
          start_client_x: event.clientX,
          start_client_y: event.clientY,
          started: false,
        };
        event.currentTarget.setPointerCapture?.(event.pointerId);
        return;
      }

      if (record.kind === 'item' && projection && grammar?.auto_align && this.projectionAutoAlignEnabled(projection)) {
        const context = AutoAlignDrag.dragContext(this.document, projection, grammar, record.id);
        if (!context) return;
        this.drag = {
          mode: 'auto_align_child',
          ref: record.id,
          projection_ref: projection.id,
          start_client_x: event.clientX,
          start_client_y: event.clientY,
          started: false,
        };
        // render() replaces the dragged ITEM subtree during auto-align updates.
        // Pointer capture on that replaceable node is therefore unstable; track
        // this gesture at window scope just like ChildGroup dragging.
        return;
      }

      if (record.kind === 'box') {
        const projection = this.projectionFor(record);
        if (!projection || record.parent_ref !== projection.group_ref) return;
        this.drag = {
          mode: 'projection',
          ref: record.id,
          projection_ref: projection.id,
          start_origin_x: projection.origin?.[0] ?? 0,
          start_origin_y: projection.origin?.[1] ?? 0,
          start_world_x: point.x,
          start_world_y: point.y,
          start_client_x: event.clientX,
          start_client_y: event.clientY,
          started: false,
        };
      } else {
        this.drag = {
          mode: 'item',
          ref: record.id,
          dx: point.x - rect.x,
          dy: point.y - rect.y,
          start_client_x: event.clientX,
          start_client_y: event.clientY,
          started: false,
        };
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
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

    if (!reference && this.selected.has(record.id)) {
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
    const readiness = grammar?.graph
      ? FlowReadiness.evaluateNode(this.document, grammar, record)
      : null;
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

    const portModel = projection && grammar?.graph
      ? FloatingPorts.model(this.document, projection, grammar, record, this.geometry)
      : null;
    if (portModel) {
      for (const port of [...portModel.input_ports, ...portModel.output_ports]) {
        const portDot = svg('circle', {
          class: `ssvg-dynamic-port ssvg-dynamic-port-${port.direction}`,
          cx: port.point[0] - rect.x,
          cy: port.point[1] - rect.y,
          r: 3,
          'data-link-ref': port.link_ref,
          'data-port-direction': port.direction,
          'data-port-angle': port.angle_deg,
        });
        group.append(portDot);
      }
    }

    if (readiness) {
      const indicator = svg('circle', {
        class: `ssvg-readiness-indicator ssvg-readiness-${readiness.status}`,
        cx: rect.w / 2 - 8,
        cy: -rect.h / 2 + 8,
        r: 4,
        'data-readiness': readiness.status,
        'aria-label': readiness.ready ? 'Execution ready' : 'Execution incomplete',
      });
      const title = svg('title');
      title.textContent = readiness.ready
        ? 'Execution ready'
        : `Execution incomplete: ${readiness.diagnostics.join('; ')}`;
      indicator.append(title);
      group.append(indicator);
    }

    const label = svg('text', {
      class: 'ssvg-label',
      x: 0,
      y: 3,
      'data-label-ref': record.id,
    });
    label.textContent = record.label;
    group.append(label);

    if (
      this.projectionFor(record)?.type === 'flowchart'
      && (this.definitionFor(record)?.behavior ?? record.data?.behavior) === 'state_source'
    ) {
      const source = record.data?.source ?? {};
      let detail = '';
      if (source.mode === 'button') detail = `emit: ${String(source.value ?? '')}`;
      else if (source.mode === 'constant') detail = (source.values ?? []).map(value => String(value)).join('  ');
      else if (source.mode === 'toggle') detail = source.current === true
        ? `ON → ${String(source.on_value ?? '')}`
        : `OFF → ${String(source.off_value ?? '')}`;
      else if (source.mode === 'slider') detail = `${String(source.value ?? 0)}  [${String(source.min ?? 0)}…${String(source.max ?? 1)}]`;

      if (detail) {
        label.setAttribute('y', '-5');
        const detailNode = svg('text', {
          class: 'ssvg-source-detail',
          x: 0,
          y: 13,
          'data-source-detail-ref': record.id,
        });
        detailNode.textContent = detail;
        group.append(detailNode);
      }
    }

    if (this.selected.has(record.id)) {
      // Selection must preserve the semantic item's rendered shape. A rectangular
      // outline made freshly created decision/terminal nodes look like generic nodes
      // until selection changed.
      group.append(itemShape('ssvg-selection-outline'));
    }

    for (const side of this.anchorSides(record)) this.renderAnchor(group, record, side, rect);
    this.renderReorderHandle(group, record, rect);
    this.bindRecordInteraction(group, record, rect);
    return group;
  }

  renderAnchorPreview(recordMap) {
    if (!this.anchorDrag) return null;
    const sourceRecord = recordMap.get(this.anchorDrag.source_ref);
    if (!sourceRecord) return null;
    const source = SsvgAnchors.anchorPoint(this.visualRecord(sourceRecord), this.anchorDrag.source_side);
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
          source: SsvgAnchors.anchorPoint(sourceVisual, link.source_anchor),
          target: SsvgAnchors.anchorPoint(targetVisual, link.target_anchor),
        }
      : SsvgAnchors.closestAnchorPair(sourceVisual, targetVisual);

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
        start_world_x: point.x,
        start_world_y: point.y,
        start_client_x: event.clientX,
        start_client_y: event.clientY,
        started: false,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    });

    label.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!root) return;
      this.selectedLinkRef = null;
      this.selected = new Set([root.id]);
      this.refreshSelectionVisual();
    });

    label.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!root) {
        this.setStatus('projection label has no explicit root node');
        return;
      }
      this.selected = new Set([root.id]);
      this.refreshSelectionVisual();
      this.editSelected();
    });

    return label;
  }

  render() {
    this.computeGeometry();
    this.world.setAttribute('transform', `translate(${this.view.x} ${this.view.y}) scale(${this.view.zoom})`);
    this.world.replaceChildren();

    const visibleProjectionRefs = this.visibleProjectionRefs();

    const recordMap = new Map([
      ...this.document.items.filter(record => visibleProjectionRefs.has(record.projection_ref)).map(record => [record.id, record]),
      ...this.document.boxes.filter(record => visibleProjectionRefs.has(record.projection_ref)).map(record => [record.id, record]),
    ]);

    for (const box of this.document.boxes.filter(record => visibleProjectionRefs.has(record.projection_ref) && record.layout?.reference !== true)) {
      const rendered = this.renderBox(box);
      if (rendered) this.world.append(rendered);
    }
    for (const item of this.document.items.filter(record => visibleProjectionRefs.has(record.projection_ref))) {
      const rendered = this.renderItem(item);
      if (rendered) this.world.append(rendered);
    }

    // Reference BOXes (for example MATRIX:c1) render after contents so an enabled
    // per-side stroke can deliberately highlight a whole semantic row/column.
    for (const box of this.document.boxes.filter(record => visibleProjectionRefs.has(record.projection_ref) && record.layout?.reference === true)) {
      const rendered = this.renderBox(box);
      if (rendered) this.world.append(rendered);
    }

    // Explicit semantic LINKs render above semantic elements. At Entity semantic
    // zoom, exact Property Links collapse to one existence edge per directed
    // Entity pair + link_type_ref; the canonical Links themselves stay unchanged.
    for (const link of this.semanticZoomLinks(recordMap)) {
      const rendered = this.renderLink(link, recordMap);
      if (rendered) this.world.append(rendered);
    }

    // Interaction handles must stay above the wide transparent Link hit paths.
    // Otherwise the Link hit target steals pointerdown from the group handle.
    for (const projection of this.document.projections) {
      if (!visibleProjectionRefs.has(projection.id)) continue;
      const grammar = ProjectionRegistry.get(projection.type);
      const handles = this.renderChildGroupHandles(projection, grammar);
      if (handles) this.world.append(handles);
    }

    const preview = this.renderAnchorPreview(recordMap);
    if (preview) this.world.append(preview);
    const endpointPreview = this.renderLinkEndpointPreview(recordMap);
    if (endpointPreview) this.world.append(endpointPreview);
    this.schedulePersist();
  }

  snapshot() {
    return structuredClone(this.document);
  }
}
