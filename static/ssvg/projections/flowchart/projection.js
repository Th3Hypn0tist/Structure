import { SsvgModel } from '../../core/model.js';

const FLOW_NODE_TYPES = Object.freeze([
  'general',
  'process',
  'decision',
  'fork',
  'merge',
  'join',
  'start',
  'end',
  'terminal',
  'delay',
  'input',
  'output',
  'subprocess',
]);

const STATE_NODE_TYPES = Object.freeze([
  'button',
  'constant',
  'toggle',
  'slider',
]);

const NODE_TYPES = Object.freeze([
  ...FLOW_NODE_TYPES,
  ...STATE_NODE_TYPES,
]);

const anchors = ['top', 'right', 'bottom', 'left'];

const flowRules = Object.fromEntries(
  anchors.map(side => [side, {
    link: true,
    link_type: 'flow',
    accept_link_types: ['flow'],
    drag_empty_create: [...NODE_TYPES],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  }]),
);

const stateRules = Object.fromEntries(
  anchors.map(side => [side, {
    link: true,
    link_type: 'state_bind',
    accept_link_types: ['state_bind'],
    required_target_kind: 'state_value',
    targeting: { minRadius: 4, maxRadius: 34, competitionScale: 0.35 },
  }]),
);

const manyMany = Object.freeze({
  min_inputs: 0,
  max_inputs: 'many',
  min_outputs: 0,
  max_outputs: 'many',
});

function profile(behavior, flow = manyMany, defaults = {}, extra = {}) {
  return {
    node_class: 'flow',
    anchors,
    anchor_rules: flowRules,
    allowed_children: [...NODE_TYPES],
    behavior,
    flow: { ...flow },
    defaults,
    editor_fields: [],
    ...extra,
  };
}

function stateProfile(mode, defaults = {}, extra = {}) {
  return {
    node_class: 'state',
    anchors,
    anchor_rules: stateRules,
    allowed_children: [],
    behavior: 'state_source',
    state: {
      direction: 'out',
      link_type: 'state_bind',
      target_kind: 'state_value',
      mode,
    },
    defaults,
    editor_fields: [],
    extension: 'structure',
    ...extra,
  };
}

const valueTypeField = Object.freeze({
  id: 'source.value_type',
  label: 'Value type',
  type: 'select',
  options: [
    { value: 'number', label: 'Number' },
    { value: 'string', label: 'String' },
    { value: 'boolean', label: 'Boolean' },
  ],
});

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  layout_class: 'float',
  auto_align: { default: true },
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
    create_types: [...NODE_TYPES],
    create_policy: 'choose',
    token_model: {
      field: null,
      rule: 'Flow carries control only. Mutable state belongs to exact Schema Property VALUE slots addressed through state_bind.',
    },
  },
  item_types: {
    // General is a drawing placeholder. It is intentionally not execution-ready
    // until enriched or converted to a concrete semantic node type.
    general: profile('general'),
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
    // Legacy package compatibility only. New authoring uses explicit start/end.
    terminal: profile('end', {
      min_inputs: 1,
      max_inputs: 'many',
      min_outputs: 0,
      max_outputs: 0,
    }, {
      label: 'End',
      data: { behavior: 'end', terminal_role: 'end' },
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
    // Flowchart Input/Output are operation shapes in the control-flow topology,
    // not graph boundary sockets. They participate in the same incoming/outgoing
    // flow machinery as other ordinary FloatingGraph nodes.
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

    // Structure state sources are not flow nodes. Creation and StateBind are
    // separate operations; StateBind targets an exact Schema Property VALUE.
    button: stateProfile('button', {
      label: 'Button',
      data: {
        behavior: 'state_source',
        source: { mode: 'button', value_type: 'string', value: 'state' },
      },
    }, {
      editor_fields: [
        valueTypeField,
        { id: 'source.value', label: 'Emit state', type: 'text' },
      ],
    }),
    constant: stateProfile('constant', {
      label: 'Constant',
      data: {
        behavior: 'state_source',
        source: { mode: 'constant', values: [0] },
      },
    }, {
      editor_fields: [
        {
          id: 'source.values',
          label: 'Values',
          type: 'text',
          codec: 'number_list',
          placeholder: '0, 1, 2',
        },
      ],
    }),
    toggle: stateProfile('toggle', {
      label: 'Toggle',
      data: {
        behavior: 'state_source',
        source: { mode: 'toggle', value_type: 'number', off_value: 0, on_value: 1, current: false },
      },
    }, {
      editor_fields: [
        valueTypeField,
        { id: 'source.off_value', label: 'Off state', type: 'text' },
        { id: 'source.on_value', label: 'On state', type: 'text' },
        { id: 'source.current', label: 'Current ON', type: 'checkbox' },
      ],
    }),
    slider: stateProfile('slider', {
      label: 'Slider',
      data: {
        behavior: 'state_source',
        source: { mode: 'slider', min: 0, max: 1, step: 0.01, value: 0 },
      },
    }, {
      editor_fields: [
        { id: 'source.min', label: 'Min', type: 'number', step: 'any' },
        { id: 'source.max', label: 'Max', type: 'number', step: 'any' },
        { id: 'source.step', label: 'Step', type: 'number', min: 0, step: 'any' },
        { id: 'source.value', label: 'Value', type: 'number', step: 'any' },
      ],
    }),
  },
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
