// Shared editor render orchestration.
//
// Owns ordering of generic render phases. Projection-specific render semantics
// stay in projection capabilities / editor render primitives.

import { ProjectionRegistry } from '../../ssvg/projections/index.js';
import { svg } from '../svg.js';

// MEMBERS edges are derived visualization only; never inserted into document.links.
function visibleMembershipEdges(editor) {
  const focus = editor.cwFocus;
  if (!focus) return null;
  const projection = editor.document.projections?.[0];
  if (projection?.layout_topology?.source !== 'cw-members') return null;
  const grammar = ProjectionRegistry.get(projection.type);
  const memberRefs = new Set(focus.refs.slice(1));
  const byRecord = new Map(editor.document.items.map(item => [item.id, item]));
  const group = svg('g', { class: 'ssvg-cw-membership-edges', 'aria-hidden': 'true' });

  const edge = (start, end, isFile = false) => {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const d = horizontal
      ? `M ${start[0]} ${start[1]} C ${start[0] + dx * .5} ${start[1]}, ${end[0] - dx * .5} ${end[1]}, ${end[0]} ${end[1]}`
      : `M ${start[0]} ${start[1]} C ${start[0]} ${start[1] + dy * .5}, ${end[0]} ${end[1] - dy * .5}, ${end[0]} ${end[1]}`;
    group.append(svg('path', {
      class: isFile ? 'ssvg-cw-membership-edge file' : 'ssvg-cw-membership-edge',
      d,
    }));
  };

  // The MEMBER tree and layout handle share one derived junction geometry.
  // Drawing only: no document.links write, no canonical Link invention.
  for (const branch of editor.childGroupsForProjection(projection, grammar)) {
    const parent = byRecord.get(branch.parent_ref);
    const parentRect = parent && editor.geometry.get(parent.id);
    if (!parentRect) continue;
    const sx = branch.side === 'right' ? parentRect.x + parentRect.w / 2
      : branch.side === 'left' ? parentRect.x - parentRect.w / 2 : parentRect.x;
    const sy = branch.side === 'bottom' ? parentRect.y + parentRect.h / 2
      : branch.side === 'top' ? parentRect.y - parentRect.h / 2 : parentRect.y;
    const junction = [branch.junction_x, branch.junction_y];
    edge([sx, sy], junction);
    for (const childId of branch.child_refs) {
      const child = byRecord.get(childId);
      if (!child || !memberRefs.has(child.entity_ref)) continue;
      const rect = editor.geometry.get(childId);
      if (!rect) continue;
      const tx = branch.side === 'right' ? rect.x - rect.w / 2
        : branch.side === 'left' ? rect.x + rect.w / 2 : rect.x;
      const ty = branch.side === 'bottom' ? rect.y - rect.h / 2
        : branch.side === 'top' ? rect.y + rect.h / 2 : rect.y;
      edge(junction, [tx, ty], child.entity_ref.startsWith('#FILE:'));
    }
  }
  return group.childNodes.length ? group : null;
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
