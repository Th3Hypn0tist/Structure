// Shared editor render orchestration.
//
// Owns ordering of generic render phases. Projection-specific render semantics
// stay in projection capabilities / editor render primitives.

import { ProjectionRegistry } from '../projections/index.js';
import { svg } from '../../websvg/svg.js';

// MEMBERS edges are derived visualization only; never inserted into document.links.
function visibleMembershipEdges(editor) {
  const focus = editor.cwFocus;
  if (!focus) return null;
  const recordByEntity = new Map(editor.document.items
    .filter(item => typeof item.entity_ref === 'string')
    .map(item => [item.entity_ref, item]));
  const parent = recordByEntity.get(focus.ref);
  const parentRect = parent && editor.geometry.get(parent.id);
  if (!parentRect) return null;

  const group = svg('g', { class: 'ssvg-cw-membership-edges', 'aria-hidden': 'true' });
  const sx = parentRect.x + parentRect.w / 2;
  const sy = parentRect.y;
  for (const ref of focus.refs.slice(1)) {
    const item = recordByEntity.get(ref);
    const rect = item && editor.geometry.get(item.id);
    if (!rect) continue;
    const tx = rect.x - rect.w / 2;
    const ty = rect.y;
    const c = Math.max(42, Math.abs(tx - sx) * 0.45);
    group.append(svg('path', {
      class: ref.startsWith('#FILE:') ? 'ssvg-cw-membership-edge file' : 'ssvg-cw-membership-edge',
      d: `M ${sx} ${sy} C ${sx + c} ${sy}, ${tx - c} ${ty}, ${tx} ${ty}`,
    }));
  }
  return group;
}

export class EditorRenderer {
  constructor(editor) {
    this.editor = editor;
  }

  render() {
    const editor = this.editor;

    editor.computeGeometry();
    editor.world.setAttribute(
      'transform',
      `translate(${editor.view.x} ${editor.view.y}) scale(${editor.view.zoom})`,
    );

    const visibleProjectionRefs = editor.visibleProjectionRefs();
    const recordMap = new Map([
      ...editor.document.items
        .filter(record => visibleProjectionRefs.has(record.projection_ref))
        .map(record => [record.id, record]),
      ...editor.document.boxes
        .filter(record => visibleProjectionRefs.has(record.projection_ref))
        .map(record => [record.id, record]),
    ]);

    const fragment = document.createDocumentFragment();
    const membership = visibleMembershipEdges(editor);
    if (membership) fragment.append(membership);

    for (
      const box of editor.document.boxes.filter(
        record => visibleProjectionRefs.has(record.projection_ref)
          && record.layout?.reference !== true,
      )
    ) {
      const rendered = editor.renderBox(box);
      if (rendered) fragment.append(rendered);
    }

    for (
      const item of editor.document.items.filter(
        record => visibleProjectionRefs.has(record.projection_ref),
      )
    ) {
      const rendered = editor.renderItem(item);
      if (rendered) fragment.append(rendered);
    }

    for (
      const box of editor.document.boxes.filter(
        record => visibleProjectionRefs.has(record.projection_ref)
          && record.layout?.reference === true,
      )
    ) {
      const rendered = editor.renderBox(box);
      if (rendered) fragment.append(rendered);
    }

    for (const link of editor.semanticZoomLinks(recordMap)) {
      const rendered = editor.renderLink(link, recordMap);
      if (rendered) fragment.append(rendered);
    }

    for (const projection of editor.document.projections) {
      if (!visibleProjectionRefs.has(projection.id)) continue;
      const grammar = ProjectionRegistry.get(projection.type);
      const handles = editor.renderChildGroupHandles(projection, grammar);
      if (handles) fragment.append(handles);
    }

    const preview = editor.renderAnchorPreview(recordMap);
    if (preview) fragment.append(preview);

    const endpointPreview = editor.renderLinkEndpointPreview(recordMap);
    if (endpointPreview) fragment.append(endpointPreview);

    // Atomic swap: if any render phase above throws, the previously visible
    // workspace remains intact instead of disappearing into a half-rendered state.
    editor.world.replaceChildren(fragment);
    editor.schedulePersist();
  }
}
