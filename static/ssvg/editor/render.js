// Shared editor render orchestration.
//
// Owns ordering of generic render phases. Projection-specific render semantics
// stay in projection capabilities / editor render primitives.

import { ProjectionRegistry } from '../projections/index.js';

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
