import { SsvgModel } from '../../core/model.js';
import { NodeGroups } from '../../core/node_groups.js';
import {
  GeneralNodeGroup,
  FlowNodeGroup,
  StateNodeGroup,
} from './nodes/index.js';

const nodes = NodeGroups.compose(
  GeneralNodeGroup,
  FlowNodeGroup,
  StateNodeGroup,
);

function canonicalItemType(entity) {
  const explicit = entity?.metadata?.structure?.node_flow_type_ref;
  if (explicit == null || explicit === '') return 'general';
  if (typeof explicit !== 'string') {
    throw new Error('NODE_FLOW_TYPE_MISMATCH: node_flow_type_ref must be a string');
  }
  const definition = nodes.item_types[explicit];
  if (!definition || definition.node_flow_type?.type_ref !== explicit) {
    throw new Error(`NODE_FLOW_TYPE_MISMATCH: unsupported node_flow_type_ref ${explicit}`);
  }
  return explicit;
}

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  layout_class: 'float',
  auto_align: { default: true },
  node_groups: nodes.groups,
  graph: {
    topology_link_type: 'flow',
    managed_node_flow_link_types: ['flow', 'state_bind'],
    authoring_cardinality: 'readiness_only',
    state_link_type: 'state_bind',
    state_model: {
      source_class: 'state',
      target_class: 'schema_property',
      target_kind: 'state_value',
      target_policy: 'exact_schema_property_value',
      cardinality: 'explicit_bindings',
    },
    create_types: nodes.types,
    create_policy: 'choose',
    token_model: {
      field: null,
      rule: 'Flow carries control only. Mutable state belongs to exact Schema Property VALUE slots addressed through state_bind.',
    },
  },
  item_types: nodes.item_types,
  canonicalItemType,
  seed(document, projection, options = {}) {
    const itemType = options.item_type ?? 'start';
    const definition = nodes.item_types[itemType];
    if (!definition) throw new Error(`Flowchart seed type is not defined: ${itemType}`);
    const defaults = structuredClone(definition.defaults ?? {});
    return SsvgModel.addItem(document, {
      ...defaults,
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: itemType,
      label: defaults.label ?? itemType,
      anchors: definition.anchors,
      output_anchor: 'center',
      auto_align_enabled: true,
      x: projection.origin[0],
      y: projection.origin[1],
      w: Number(defaults.w ?? 140),
      h: Number(defaults.h ?? 46),
      data: structuredClone(defaults.data ?? { behavior: definition.behavior ?? 'general' }),
    }).id;
  },
});
