import {
  FLOWCHART_ANCHORS,
  FLOWCHART_NODE_TYPES,
  FLOW_NODE_TYPES,
} from './catalog.js';

const flowRules = Object.freeze(Object.fromEntries(
  FLOWCHART_ANCHORS.map(side => [side, {
    link: true,
    link_type: 'flow',
    accept_link_types: ['flow'],
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  }]),
));

const manyMany = Object.freeze({
  min_inputs: 0,
  max_inputs: 'many',
  min_outputs: 0,
  max_outputs: 'many',
});

function profile(behavior, flow = manyMany, defaults = {}, extra = {}) {
  const stateBindPoints = Array.isArray(extra.state_bind_points) ? extra.state_bind_points : [];
  const accepts = [];
  if (flow.max_inputs !== 0) {
    accepts.push({ link_type_ref: 'flow', direction: 'incoming' });
  }
  if (flow.max_outputs !== 0) {
    accepts.push({ link_type_ref: 'flow', direction: 'outgoing' });
  }
  if (stateBindPoints.length) {
    accepts.push({ link_type_ref: 'state_bind', direction: 'incoming' });
  }
  return {
    node_group_ref: 'flow',
    node_class: 'flow',
    anchors: [...FLOWCHART_ANCHORS],
    anchor_rules: flowRules,
    allowed_children: [...FLOWCHART_NODE_TYPES],
    behavior,
    node_flow_type: {
      type_ref: extra.node_flow_type_ref ?? behavior,
      accepts,
    },
    flow: { ...flow },
    defaults,
    editor_fields: [],
    ...extra,
  };
}

export const FlowNodeGroup = Object.freeze({
  id: 'flow',
  label: 'Flow nodes',
  creation: {
    routes: [
      {
        target_group: 'general',
        relation: 'parent',
        direction: 'outgoing',
        layout_topology: true,
      },
      {
        target_group: 'flow',
        relation: 'flow',
        direction: 'outgoing',
        layout_topology: true,
        requires_source_flow_output: true,
        requires_target_flow_input: true,
      },
      {
        target_group: 'state',
        relation: 'state_bind',
        direction: 'incoming',
        layout_topology: false,
        requires_source_bind_points: true,
      },
    ],
  },
  types: FLOW_NODE_TYPES,
  item_types: {
    process: profile('process', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Process',
      data: { behavior: 'process', process: { operation: '' } },
    }, {
      editor_fields: [
        { id: 'process.operation', label: 'Operation', type: 'text' },
      ],
    }),
    decision: profile('decision', {
      min_inputs: 1,
      max_inputs: 'many',
      min_outputs: 1,
      max_outputs: 'many',
    }, {
      label: 'Decision',
      data: { behavior: 'decision' },
    }, {
      editor_fields: [],
      port_model: {
        kind: 'opposed_dynamic_sets',
        center_angle_delta: 180,
        orientation_modes: ['automatic', 'fixed'],
      },
      state_bind_points: [
        {
          id: 'condition',
          label: 'Condition',
          target_kind: 'state_input',
        },
      ],
      branch_semantics: {
        authority: 'canonical outgoing flow Link Property value.properties',
        branch_name_field: 'branch_name',
        predicate_field: 'condition',
        comparison_operators: ['eq', 'neq', 'lt', 'lte', 'gt', 'gte'],
        logical_operators: ['and', 'or', 'not'],
        operands: ['state_ref', 'literal', 'nested_expression'],
        evaluation: 'evaluate all predicates; exactly one may match; default is used only when no predicate matches',
        implicit_first_match: false,
      },
    }),
    fork: profile('fork', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 2,
      max_outputs: 'many',
    }, {
      label: 'Fork',
      data: { behavior: 'fork' },
    }),
    merge: profile('merge', {
      min_inputs: 2,
      max_inputs: 'many',
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Merge',
      data: { behavior: 'merge' },
    }),
    join: profile('join', {
      min_inputs: 2,
      max_inputs: 'many',
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Join',
      data: { behavior: 'join', join: { policy: 'all_connected' } },
    }),
    start: profile('start', {
      min_inputs: 0,
      max_inputs: 0,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Start',
      data: { behavior: 'start' },
    }),
    end: profile('end', {
      min_inputs: 1,
      max_inputs: 'many',
      min_outputs: 0,
      max_outputs: 0,
    }, {
      label: 'End',
      data: { behavior: 'end' },
    }),
    terminal: profile('end', {
      min_inputs: 1,
      max_inputs: 'many',
      min_outputs: 0,
      max_outputs: 0,
    }, {
      label: 'End',
      data: { behavior: 'end', terminal_role: 'end' },
    }, {
      creatable: false,
      node_flow_type_ref: 'terminal',
    }),
    delay: profile('delay', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Delay',
      data: { behavior: 'delay', delay: { duration: 1, unit: 's' } },
    }, {
      state_bind_points: [
        {
          id: 'duration',
          label: 'Duration',
          target_kind: 'state_input',
        },
      ],
      editor_fields: [
        { id: 'delay.duration', label: 'Duration', type: 'number', min: 0, step: 'any' },
        {
          id: 'delay.unit',
          label: 'Unit',
          type: 'select',
          options: [
            { value: 'ms', label: 'ms' },
            { value: 's', label: 's' },
          ],
        },
      ],
    }),
    input: profile('input', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Input',
      data: { behavior: 'input', io: { name: '' } },
    }, {
      editor_fields: [{ id: 'io.name', label: 'Input name', type: 'text' }],
    }),
    output: profile('output', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Output',
      data: { behavior: 'output', io: { name: '' } },
    }, {
      editor_fields: [{ id: 'io.name', label: 'Output name', type: 'text' }],
    }),
    subprocess: profile('subprocess', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 1,
      max_outputs: 1,
    }, {
      label: 'Subprocess',
      data: { behavior: 'subprocess', subprocess: { target_ref: '' } },
    }, {
      editor_fields: [{ id: 'subprocess.target_ref', label: 'Target ref', type: 'text' }],
    }),
  },
});
