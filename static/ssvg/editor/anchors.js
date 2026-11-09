// Shared editor anchor service.
//
// Owns generic editor anchor availability/rules. Projection-specific semantics
// are data supplied through projection definitions. Geometry stays in
// core/anchors.js.

import { WebSvgAnchors } from '../../websvg/anchors.js';

export class EditorAnchors {
  constructor(editor) {
    this.editor = editor;
  }

  isTopLevelSemanticParent(record) {
    const projection = this.editor.projectionFor(record);
    return Boolean(projection && record?.parent_ref === projection.group_ref);
  }

  isBindable(record) {
    if (!record || record.role === 'cell') return false;
    return this.isTopLevelSemanticParent(record)
      || this.editor.definitionFor(record)?.bindable === true;
  }

  sides(record) {
    const sides = new Set(record?.anchors ?? []);
    if (this.isBindable(record)) {
      for (const side of this.editor.definitionFor(record)?.bind_sides ?? WebSvgAnchors.SIDES) {
        sides.add(side);
      }
    }
    return [...sides];
  }

  rule(record, side) {
    const semantic = this.editor.definitionFor(record)?.anchor_rules?.[side] ?? null;
    const bind = this.isBindable(record)
      ? {
          bind: true,
          targeting: {
            minRadius: 4,
            maxRadius: 14,
            competitionScale: 0.4,
          },
        }
      : null;
    return semantic || bind ? { ...(bind ?? {}), ...(semantic ?? {}) } : null;
  }

  // Canonical target semantics are independent from anchor position.
  // main -> Entity, prop -> owner-scoped Property; neither is a new Entity.
  canonicalTarget(record) {
    if (!record?.entity_ref) return null;
    if (record.property_ref) {
      return { type: 'prop', entity_ref: record.entity_ref,
        property_ref: record.property_ref };
    }
    return { type: 'main', entity_ref: record.entity_ref };
  }

  point(record, side) {
    return WebSvgAnchors.anchorPoint(record, side);
  }

  closestPair(source, target) {
    return WebSvgAnchors.closestAnchorPair(source, target);
  }
}
