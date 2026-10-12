import { SsvgModel } from '../core/model.js';

const NODE_TYPES = Object.freeze([
  'general',
  'process',
  'decision',
  'join',
  'terminal',
  'delay',
  'input',
  'output',
  'subprocess',
]);

const flowRules = Object.fromEntries(
  ['top', 'right', 'bottom', 'left'].map(side => [side, {
    link: true,
    link_type: 'flow',
    drag_empty_create: [...NODE_TYPES],
    drag_empty_title: 'Flowchart node',
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  }]),
);

const anchors = ['top', 'right', 'bottom', 'left'];
const manyMany = Object.freeze({
  min_inputs: 0,
  max_inputs: 'many',
  min_outputs: 0,
  max_outputs: 'many',
});

function profile(behavior, flow = manyMany, defaults = {}) {
  return {
    anchors,
    anchor_rules: flowRules,
    allowed_children: [...NODE_TYPES],
    behavior,
    flow: { ...flow },
    defaults,
  };
}

export const FlowchartProjection = Object.freeze({
  id: 'flowchart',
  label: 'Flowchart',
  layout_class: 'float',
  auto_align: { default: true },
  graph: {
    topology_link_type: 'flow',
    create_types: [...NODE_TYPES],
    create_policy: 'choose',
  },
  item_types: {
    // General is the FloatingNode base profile: many -> many by default.
    // 1 -> many branching is expressed by cardinality data, not a fork type.
    general: profile('general'),
    process: profile('general'),
    decision: profile('select', {
      min_inputs: 1,
      max_inputs: 1,
      min_outputs: 2,
      max_outputs: 'many',
    }),
    join: profile('join', {
      min_inputs: 2,
      max_inputs: 2,
      min_outputs: 1,
      max_outputs: 'many',
    }),
    terminal: profile('terminal', {
      min_inputs: 0,
      max_inputs: 'many',
      min_outputs: 0,
      max_outputs: 0,
    }, {
      label: 'End',
      data: { behavior: 'terminal', terminal_role: 'end' },
    }),
    delay: profile('delay'),
    // Flowchart Input/Output are operation shapes in the control-flow topology,
    // not graph boundary sockets. They participate in the same incoming/outgoing
    // flow machinery as other ordinary FloatingGraph nodes.
    input: profile('input'),
    output: profile('output'),
    subprocess: profile('subprocess'),
  },
  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'terminal',
      label: 'Start',
      output_anchor: 'center',
      x: projection.origin[0],
      y: projection.origin[1],
      w: 140,
      h: 46,
      data: {
        behavior: 'start',
        terminal_role: 'start',
        flow: {
          min_inputs: 0,
          max_inputs: 0,
          min_outputs: 0,
          max_outputs: 'many',
        },
      },
    }).id;
  },
});
