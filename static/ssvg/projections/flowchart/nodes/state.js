import {
  FLOWCHART_ANCHORS,
  STATE_NODE_TYPES,
} from './catalog.js';

const stateRules = Object.freeze(Object.fromEntries(
  FLOWCHART_ANCHORS.map(side => [side, {
    link: true,
    link_type: 'state_bind',
    accept_link_types: ['state_bind'],
    required_target_kind: 'state_value',
    targeting: { minRadius: 4, maxRadius: 34, competitionScale: 0.35 },
  }]),
));

function stateProfile(mode, defaults = {}, extra = {}) {
  return {
    node_group_ref: 'state',
    node_class: 'state',
    anchors: [...FLOWCHART_ANCHORS],
    anchor_rules: stateRules,
    allowed_children: [],
    behavior: 'state_source',
    node_flow_type: {
      type_ref: mode,
      accepts: [{ link_type_ref: 'state_bind', direction: 'outgoing' }],
    },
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

export const StateNodeGroup = Object.freeze({
  id: 'state',
  label: 'State nodes',
  creation: {
    routes: [
      {
        target_group: 'flow',
        relation: 'state_bind',
        direction: 'outgoing',
        layout_topology: false,
        requires_target_bind_points: true,
      },
    ],
  },
  types: STATE_NODE_TYPES,
  item_types: {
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
      editor_fields: [{
        id: 'source.values',
        label: 'Values',
        type: 'text',
        codec: 'number_list',
        placeholder: '0, 1, 2',
      }],
    }),
    toggle: stateProfile('toggle', {
      label: 'Toggle',
      data: {
        behavior: 'state_source',
        source: {
          mode: 'toggle',
          value_type: 'number',
          off_value: 0,
          on_value: 1,
          current: false,
        },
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
});
