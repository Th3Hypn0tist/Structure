import { SsvgModel } from '../core/model.js';

export const MindmapProjection = Object.freeze({
  id: 'mindmap',
  label: 'Mindmap',
  item_types: {
    node: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: ['node'] },
  },
  seed(document, projection) {
    const root = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'node', label: 'Mindmap', x: projection.origin[0], y: projection.origin[1], w: 170, h: 54,
    });
    const left = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: root.id,
      item_type: 'node', label: 'Idea A', x: projection.origin[0] - 210, y: projection.origin[1] + 120,
    });
    const right = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: root.id,
      item_type: 'node', label: 'Idea B', x: projection.origin[0] + 210, y: projection.origin[1] + 120,
    });
    SsvgModel.addLink(document, { projection_ref: projection.id, source_ref: root.id, target_ref: left.id, link_type: 'branch' });
    SsvgModel.addLink(document, { projection_ref: projection.id, source_ref: root.id, target_ref: right.id, link_type: 'branch' });
    return root.id;
  },
  defaultChildType() { return 'node'; },
});
