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

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  layout_class: 'float',
  auto_align: { default: true },
  node_groups: nodes.groups,
  graph: {
    topology_link_type: 'flow',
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
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'start',
      label: 'Start',
      output_anchor: 'center',
      x: projection.origin[0],
      y: projection.origin[1],
      w: 140,
      h: 46,
      data: {
        behavior: 'start',
        flow: {
          min_inputs: 0,
          max_inputs: 0,
          min_outputs: 1,
          max_outputs: 1,
        },
      },
    }).id;
  },
});
