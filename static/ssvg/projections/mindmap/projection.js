import { SsvgModel } from '../../core/model.js';
import { NodeGroups } from '../../core/node_groups.js';
import { GraphNodeGroup } from './nodes/index.js';

const nodes = NodeGroups.compose(GraphNodeGroup);

export const MindmapProjection = Object.freeze({
  id: 'mindmap',
  label: 'Mindmap',
  authoring: {
    add_menu: false,
  },
  layout_class: 'float',
  auto_align: { default: true },
  node_groups: nodes.groups,
  graph: {
    topology_link_type: 'parent',
    authoring_cardinality: 'structural',
    create_types: nodes.types,
    create_policy: 'direct',
    acyclic: true,
  },
  item_types: nodes.item_types,
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'node',
      label: 'Mindmap',
      anchors: ['top', 'right', 'bottom', 'left'],
      output_anchor: 'right',
      auto_align_enabled: true,
      w: 170,
      h: 54,
    }).id;
  },
});
