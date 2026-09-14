// Structure application chrome. Workspace owns projection/session state only.
import { SDOM } from './webgui/sdom.js';

const ui = SDOM;
const { h, button, input, mount } = ui;
const label = (text, control, className = '') => h('label', { className }, [text, control]);
const output = props => h('output', props);
const toggle = (id, text) => label('', [input({ id, type: 'checkbox', checked: true }), h('span', { text })], 'view-toggle active');

const scene = h('canvas', { id: 'scene' });
const gizmoLabels = h('div', { id: 'gizmoLabels', attrs: { 'aria-hidden': 'true' } }, [
  h('span', { id: 'gizmoX', className: 'gizmo-label x', text: 'X' }),
  h('span', { id: 'gizmoY', className: 'gizmo-label y', text: 'Y' }),
  h('span', { id: 'gizmoZ', className: 'gizmo-label z', text: 'Z' }),
]);

const brand = h('div', { className: 'structure-brand', attrs: { 'aria-label': 'AIGM - Structure' } }, [
  h('a', { className: 'structure-brand-link', href: 'https://aigm.fi', attrs: { 'aria-label': 'AIGM' } }, [h('img', { className: 'structure-brand-logo', src: '/images/AIGM-LOGO-tight.png', alt: 'AIGM' })]),
  h('span', { className: 'structure-brand-separator', text: '-', attrs: { 'aria-hidden': 'true' } }),
  h('strong', { text: 'Structure' }),
]);
const errorButton = button('ERRORS 0', { id: 'errorReportButton', className: 'error-report-button', title: 'Copy captured errors to clipboard', attrs: { 'aria-live': 'polite' } });
const toolbar = h('header', { id: 'toolbar' }, [
  brand,
  button('New', { id: 'newWorkspace' }),
  button('Save', { id: 'save' }),
  button('Load', { id: 'load' }),
  button('Add CW', { id: 'addCWSource', title: 'Load a self-contained CW package folder' }),
  button('Settings', { id: 'settingsButton' }),
  h('span', { id: 'status', text: 'booting' }),
  errorButton,
]);

const nodeSize = label('', [
  h('span', { text: 'NODE SIZE' }),
  input({ id: 'nodeMasterSize', type: 'range', min: '0.35', max: '2.50', step: '0.05', value: '1' }),
  output({ id: 'nodeMasterSizeValue', value: '1.00×', text: '1.00×' }),
], 'node-size-control');
const propsSize = label('', [
  h('span', { text: 'PROPS SIZE' }),
  input({ id: 'propertyPanelSize', type: 'range', min: '0.25', max: '2.50', step: '0.05', value: '1' }),
  output({ id: 'propertyPanelSizeValue', value: '1.00×', text: '1.00×' }),
], 'node-size-control property-size-control');
const rightControls = h('aside', { id: 'rightControls', attrs: { 'aria-label': 'View controls' } }, [
  h('div', { className: 'right-control-fixed' }, [toggle('gridToggle', 'GRID'), toggle('snapToggle', 'SNAP')]),
  h('details', { className: 'right-control-group', open: true }, [
    h('summary', { text: 'VIEW' }),
    h('div', { id: 'viewControls', className: 'right-control-body' }, [nodeSize, propsSize]),
  ]),
  h('details', { className: 'right-control-group', open: true }, [
    h('summary', { text: 'VISIBILITY' }),
    h('div', { id: 'projectionControls', className: 'right-control-body', attrs: { 'aria-label': 'Projection visibility' } }),
  ]),
]);

const entityEditor = h('aside', { id: 'entityEditor' }, [
  h('h3', { text: 'CW Entity' }),
  h('div', { id: 'entityEditorEmpty', text: 'Select one canonical CW Entity to edit' }),
  h('div', { id: 'entityEditorFields', hidden: true }),
]);

const settings = h('aside', { id: 'settings', hidden: true }, [
  h('h3', { text: 'Camera' }),
  label('FOV ', [input({ id: 'fov', type: 'range', min: '15', max: '170', value: '60' }), output({ id: 'fovValue', value: '60°', text: '60°' })]),
  label('Move speed ', input({ id: 'moveSpeed', type: 'number', min: '0.1', step: '0.1', value: '6' })),
  label('Mouse sensitivity ', input({ id: 'mouseSensitivity', type: 'number', min: '0.0001', step: '0.0001', value: '0.0025' })),
  label('Wheel zoom speed ', input({ id: 'wheelZoomSpeed', type: 'number', min: '0.001', step: '0.001', value: '0.015' })),
  label('Drag reference speed ', input({ id: 'dragPanSpeed', type: 'number', min: '0.001', step: '0.001', value: '0.01' })),
  h('hr'),
  h('h3', { text: 'Links' }),
  label('Type spacing ', input({ id: 'anchorSpacing', type: 'number', min: '0.05', step: '0.01', value: '0.28' })),
  label('Row offset ', input({ id: 'anchorOffset', type: 'number', min: '0.1', step: '0.01', value: '0.58' })),
  label('Flow speed ', input({ id: 'baseLinkSpeed', type: 'number', step: '0.05', value: '0.15' })),
  h('hr'),
  h('h3', { text: 'Event Playback' }),
  label('Active link speed ', input({ id: 'activeLinkSpeed', type: 'number', step: '0.1', value: '2' })),
  label('Effect travel (s) ', input({ id: 'effectTravel', type: 'number', step: '0.1', value: '1.2' })),
]);

const selectionBox = h('div', { id: 'selectionBox', hidden: true });
const help = h('div', { id: 'help', text: 'LMB: select Projection node · Ctrl/Shift: multi-select · RMB: orbit · wheel: zoom · gizmo: edit Projection layout' });
mount(document.body, [scene, gizmoLabels, toolbar, rightControls, entityEditor, settings, selectionBox, help]);

const syncToolbarClearance = () => ui.vars(document.documentElement, { 'toolbar-clearance': `${Math.ceil(toolbar.getBoundingClientRect().bottom + 8)}px` });
new ResizeObserver(syncToolbarClearance).observe(toolbar);
window.addEventListener('resize', syncToolbarClearance);
syncToolbarClearance();

const errors = [];
function normalizeError(value) {
  if (value instanceof Error) return { message: value.message, stack: value.stack };
  if (typeof value === 'string') return { message: value, stack: '' };
  return { message: JSON.stringify(value), stack: '' };
}
function refreshErrorButton() {
  errorButton.textContent = `ERRORS ${errors.length}`;
  errorButton.classList.toggle('has-errors', errors.length > 0);
}
function recordError(entry) {
  errors.push({ timestamp: new Date().toISOString(), ...entry });
  refreshErrorButton();
}
function reportStructureError(error, context = {}) {
  recordError({ type: context.type ?? 'caught_error', ...normalizeError(error), ...context });
}
window.addEventListener('error', event => {
  if (event instanceof ErrorEvent) recordError({ type: 'runtime_error', message: event.message, stack: event.error?.stack ?? '', source: event.filename, line: event.lineno, column: event.colno });
  else if (event.target?.src || event.target?.href) recordError({ type: 'resource_error', message: `Failed to load resource: ${event.target.src || event.target.href}`, source: event.target.src || event.target.href });
}, true);
window.addEventListener('unhandledrejection', event => recordError({ type: 'unhandled_rejection', ...normalizeError(event.reason) }));
function errorReportText() {
  return ['STRUCTURE ERROR REPORT', `generated: ${new Date().toISOString()}`, `url: ${location.href}`, `user_agent: ${navigator.userAgent}`, `error_count: ${errors.length}`, '', ...errors.flatMap((error, index) => [`[${index + 1}] ${error.timestamp} ${error.type}`, `message: ${error.message}`, error.source ? `source: ${error.source}:${error.line ?? 0}:${error.column ?? 0}` : '', error.stack ? `stack:\n${error.stack}` : '', ''])].join('\n');
}
errorButton.addEventListener('click', async () => {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
  await navigator.clipboard.writeText(errorReportText());
  errorButton.textContent = `COPIED ${errors.length}`;
  setTimeout(refreshErrorButton, 900);
});
refreshErrorButton();

export const StructureUiShell = Object.freeze({ toolbar, rightControls, entityEditor, settings });
export const StructureErrorLog = errors;
export { reportStructureError };
