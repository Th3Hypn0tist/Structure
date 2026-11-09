// Workspace/view/persistence coordination for the Structure SSVG editor.
//
// This module owns All/Frame view state transitions and persisted workspace
// serialization. It deliberately does not own projection semantics, rendering
// algorithms or pointer/drag interactions.

import { SsvgPackageModel } from '../core/package_model.js';
import { CanonicalLinkAdapter } from '../core/canonical_link_adapter.js';
import { cwNavigation } from '../../cw/navigation.js';
import { SDOM } from '../../webgui/sdom.js';

export class EditorWorkspace {
  constructor(editor) {
    this.editor = editor;
    this.persistInFlight = false;
    this.pendingPersist = null;
  }

  persistedState() {
    const editor = this.editor;
    this.persistActiveViewPlacements();
    return {
      version: '1.2.0',
      document: structuredClone(editor.document),
      workspace_manifest: structuredClone(editor.workspaceManifest),
      workspace_frames: [...editor.workspaceFrames.values()].map(frame => structuredClone(frame)),
      all_view: structuredClone(editor.allView),
      active_view_ref: editor.activeViewRef,
      view: {
        x: Number(editor.view.x),
        y: Number(editor.view.y),
        zoom: Number(editor.view.zoom),
      },
      projection_sequence: Number(editor.projectionSequence),
      cw_source: editor.cwSource ? structuredClone(editor.cwSource) : null,
      cw_navigation: editor.cwFocus
        ? { ref: editor.cwFocus.ref, page: editor.cwFocus.page } : null,
      cw_view_states: [...editor.cwViewStates.entries()].map(
        ([key, value]) => [key, structuredClone(value)]),

    };
  }

  restorePersistedState(state) {
    const editor = this.editor;
    if (!state || state.version !== '1.2.0') throw new Error('unsupported persisted SSVG state');

    editor.document = structuredClone(state.document);
    editor.cwViewStates = new Map(state.cw_view_states ?? []);
    editor.workspaceManifest = structuredClone(state.workspace_manifest);
    editor.workspaceFrames = new Map(
      (state.workspace_frames ?? []).map(frame => [frame.id, structuredClone(frame)]),
    );
    editor.allView = structuredClone(state.all_view);
    editor.activeViewRef = typeof state.active_view_ref === 'string'
      ? state.active_view_ref
      : 'all';
    editor.view = {
      x: Number(state.view?.x ?? 0),
      y: Number(state.view?.y ?? 0),
      zoom: Number(state.view?.zoom ?? 1),
    };
    editor.projectionSequence = Number(state.projection_sequence ?? 0);
    editor.cwSource = state.cw_source
      ? {
          source_id: String(state.cw_source.source_id ?? ''),
          name: String(state.cw_source.name ?? 'CW'),
        }
      : null;
    if (editor.cwSource && !editor.cwSource.source_id) {
      throw new Error('persisted SSVG cw_source requires source_id');
    }
    editor.cwNavigation = editor.cwSource ? cwNavigation(editor.document.cw) : null;
    editor.cwFocus = null;
    if (editor.cwNavigation?.absRefs.length) {
      const requested = state.cw_navigation?.ref;
      const ref = editor.cwNavigation.absRefs.includes(requested)
        ? requested : editor.cwNavigation.roots[0];
      editor.cwFocus = editor.cwNavigation.view(ref, state.cw_navigation?.page ?? 0);
    }

    for (const projection of editor.document.projections ?? []) {
      if (Object.prototype.hasOwnProperty.call(projection, 'auto_align_enabled')) {
        throw new Error('persisted SSVG projection contains obsolete auto_align_enabled state');
      }
    }
    for (const item of editor.document.items ?? []) {
      if (typeof item.auto_align_enabled !== 'boolean') {
        throw new Error(`persisted SSVG item lacks node-local auto_align_enabled: ${item.id}`);
      }
    }

    if (editor.activeViewRef !== 'all' && !editor.workspaceFrames.has(editor.activeViewRef)) {
      editor.activeViewRef = 'all';
    }
    CanonicalLinkAdapter.rebuildDerivedLinks(editor.document);

    // Interaction state is explicitly transient and must never be restored.
    editor.selection.clearRecords();
    editor.selection.clearLink();
    editor.hoverAnchorId = null;
    editor.drag = null;
    editor.reorderDrag = null;
    editor.panDrag = null;
    editor.anchorDrag = null;
    editor.linkEndpointDrag = null;
    editor.childGroupDrag = null;
  }

  schedulePersist() {
    const editor = this.editor;
    if (!editor.onPersist) return;
    const state = this.persistedState();
    const serialized = JSON.stringify(state);
    if (
      serialized === editor.lastPersistedJson
      || serialized === this.pendingPersist?.serialized
    ) return;

    clearTimeout(editor.persistTimer);
    editor.persistTimer = setTimeout(() => {
      this.pendingPersist = { state, serialized };
      void this.drainPersistQueue();
    }, 120);
  }

  async drainPersistQueue() {
    const editor = this.editor;
    if (this.persistInFlight || !editor.onPersist) return;

    this.persistInFlight = true;
    try {
      while (this.pendingPersist) {
        const current = this.pendingPersist;
        this.pendingPersist = null;
        if (current.serialized === editor.lastPersistedJson) continue;

        try {
          await editor.onPersist(current.state);
          editor.lastPersistedJson = current.serialized;
        } catch (error) {
          editor.diagnostics.captureError(error, 'persist');
          editor.setStatus(`persist failed: ${error?.message ?? error}`);
        }
      }
    } finally {
      this.persistInFlight = false;
      if (this.pendingPersist) void this.drainPersistQueue();
    }
  }

  async flushPersist() {
    const editor = this.editor;
    if (!editor.onPersist) throw new Error('CW Save requires a persistence handler');
    clearTimeout(editor.persistTimer);
    editor.persistTimer = null;

    // Persist exactly the current full canonical CW, including edits that have
    // not yet reached the normal debounce timer.
    const state = this.persistedState();
    const serialized = JSON.stringify(state);
    if (serialized !== editor.lastPersistedJson) {
      this.pendingPersist = { state, serialized };
    }

    while (this.persistInFlight) {
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    await this.drainPersistQueue();
    if (editor.lastPersistedJson !== serialized) {
      throw new Error('CW Save aborted: current canonical model was not persisted');
    }
  }

  renderViewTabs() {
    const editor = this.editor;
    if (!editor.viewTabs) return;
    editor.viewTabs.replaceChildren();

    const appendTab = (ref, label) => {
      const tab = SDOM.button(label, {
        attrs: {
          'data-view-ref': ref,
          'aria-pressed': String(editor.activeViewRef === ref),
        },
        on: { click: () => this.switchView(ref) },
      });
      tab.className = `ssvg-view-tab${editor.activeViewRef === ref ? ' active' : ''}`;
      editor.viewTabs.append(tab);
    };

    appendTab('all', editor.workspaceManifest.all_view?.label ?? 'All');
    for (const descriptor of editor.workspaceManifest.frames) {
      appendTab(descriptor.id, descriptor.label);
    }
  }

  activeFrame() {
    const editor = this.editor;
    return editor.activeViewRef === 'all'
      ? null
      : editor.workspaceFrames.get(editor.activeViewRef) ?? null;
  }

  visibleProjectionRefs() {
    const editor = this.editor;
    if (editor.activeViewRef === 'all') {
      return new Set(editor.document.projections.map(projection => projection.id));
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
    const editor = this.editor;
    if (editor.activeViewRef === 'all') {
      for (const projection of editor.document.projections) {
        SsvgPackageModel.setAllPlacement(editor.allView, projection.id, {
          x: Number(projection.origin?.[0] ?? 0),
          y: Number(projection.origin?.[1] ?? 0),
          scale: 1,
        });
      }
      return;
    }

    const frame = this.activeFrame();
    if (!frame) return;
    const projectionMap = new Map(
      editor.document.projections.map(projection => [projection.id, projection]),
    );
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
    const editor = this.editor;
    const projectionMap = new Map(
      editor.document.projections.map(projection => [projection.id, projection]),
    );

    if (viewRef === 'all') {
      for (const [parentRef, projection] of projectionMap) {
        const placement = editor.allView.placements?.[parentRef];
        if (!placement) continue;
        projection.origin = [Number(placement.x ?? 0), Number(placement.y ?? 0)];
      }
      return;
    }

    const frame = editor.workspaceFrames.get(viewRef);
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
    const editor = this.editor;
    if (viewRef !== 'all' && !editor.workspaceFrames.has(viewRef)) return;
    if (editor.activeViewRef === viewRef) return;

    this.persistActiveViewPlacements();
    editor.activeViewRef = viewRef;
    editor.parentSelection.clear();
    editor.selection.clearRecords();
    this.applyViewPlacements(viewRef);
    this.renderViewTabs();
    editor.render();

    const label = viewRef === 'all'
      ? (editor.workspaceManifest.all_view?.label ?? 'All')
      : (editor.workspaceManifest.frames.find(frame => frame.id === viewRef)?.label ?? viewRef);
    editor.setStatus(`view: ${label}`);
  }

  parentProjectionForRecord(record) {
    return this.editor.projectionFor(record);
  }

  toggleAllParentSelection(record) {
    const editor = this.editor;
    if (editor.activeViewRef !== 'all') return false;
    const projection = this.parentProjectionForRecord(record);
    if (!projection) return false;

    if (editor.parentSelection.has(projection.id)) editor.parentSelection.delete(projection.id);
    else editor.parentSelection.add(projection.id);

    editor.selection.clearRecords();
    editor.render();
    editor.setStatus(
      editor.parentSelection.size
        ? `${editor.parentSelection.size} Parent${editor.parentSelection.size === 1 ? '' : 's'} selected · release Shift`
        : 'Parent selection cleared',
    );
    return true;
  }

  finishAllParentSelection() {
    const editor = this.editor;
    if (editor.activeViewRef !== 'all' || editor.parentSelection.size < 2) {
      if (editor.parentSelection.size) {
        editor.parentSelection.clear();
        editor.render();
      }
      return;
    }

    this.persistActiveViewPlacements();
    const refs = [...editor.parentSelection];
    const result = SsvgPackageModel.createFrameForParentSet(
      editor.workspaceManifest,
      editor.workspaceFrames,
      refs,
    );

    editor.parentSelection.clear();
    this.renderViewTabs();
    this.switchView(result.frame.id);
    editor.setStatus(
      result.created
        ? `created Frame: ${result.frame.label}`
        : `opened Frame: ${result.frame.label}`,
    );
  }
}
