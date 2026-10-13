export const FLOW_NODE_TYPES = Object.freeze([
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

export const STATE_NODE_TYPES = Object.freeze([
  'button',
  'constant',
  'toggle',
  'slider',
]);

export const FLOWCHART_NODE_TYPES = Object.freeze([
  ...FLOW_NODE_TYPES,
  ...STATE_NODE_TYPES,
]);

export const FLOWCHART_ANCHORS = Object.freeze(['top', 'right', 'bottom', 'left']);
