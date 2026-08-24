// Structure application chrome. All DOM objects are created through SDOM.
(() => {
  const ui = window.SDOM;
  if (!ui) throw new Error('SDOM must load before Structure UI shell');
  const { h, button, input, select, textarea, field, row, stack, dialog, mount } = ui;

  const divider = () => h('span', { className: 'divider' });
  const label = (text, control, className = '') => h('label', { className }, [text, control]);
  const output = props => h('output', props);
  const sectionHeading = (key, text) => button(text, { className: 'entity-info-heading', dataset: { infoSectionToggle: key }, attrs: { 'aria-expanded': 'true' } });
  const infoSection = (key, text, children) => h('section', { className: 'entity-info-section', dataset: { infoSection: key } }, [sectionHeading(key, text), h('div', { className: 'entity-info-body' }, children)]);
  const toggle = (id, text) => label('', [input({ id, type: 'checkbox', checked: true }), h('span', { text })], 'view-toggle active');

  const scene = h('canvas', { id: 'scene' });
  const nodeLabels = h('div', { id: 'nodeLabels', hidden: true, attrs: { 'aria-hidden': 'true' } });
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
  const propertyGroup = h('div', { className: 'tool-group', attrs: { 'aria-label': 'Add Property' } }, [
    h('span', { className: 'group-title', text: 'Add Property' }),
    button('+ Link', { id: 'addLink' }),
    button('+ Event', { id: 'addEvent' }),
  ]);
  const errorButton = button('ERRORS 0', { id: 'errorReportButton', className: 'error-report-button', title: 'Copy captured errors to clipboard', attrs: { 'aria-live': 'polite' } });
  const toolbar = h('header', { id: 'toolbar' }, [
    brand,
    button('+ Entity', { id: 'addEntity' }),
    button('Delete', { id: 'deleteEntity' }),
    divider(),
    propertyGroup,
    divider(),
    label('Ruleset ', select({ id: 'rulesetView' }), 'compact'),
    divider(),
    button('New', { id: 'newWorkspace' }),
    button('Save', { id: 'save' }),
    button('Load', { id: 'load' }),
    button('Export CW', { id: 'exportCw' }),
    button('Publish Abstraction', { id: 'publishAbstraction' }),
    button('Mount Abstraction', { id: 'mountAbstraction' }),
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
      h('div', { id: 'viewControls', className: 'right-control-body' }, [nodeSize, propsSize, button('SHOW ALL PROPS', { id: 'showAllProps', className: 'show-all-props-control' })]),
    ]),
    h('details', { className: 'right-control-group', open: true }, [
      h('summary', { text: 'VISIBILITY' }),
      h('div', { id: 'projectionControls', className: 'right-control-body', attrs: { 'aria-label': 'Projection visibility' } }),
    ]),
    button('RESET EVENTS', { id: 'resetEvents', className: 'show-all-props-control reset-events-control' }),
  ]);

  const entityFields = h('div', { id: 'entityEditorFields', hidden: true }, [
    infoSection('identity', 'Identity', [
      h('div', { className: 'entity-id-row' }, ['ID ', h('code', { id: 'entityId' })]),
      label('Name ', input({ id: 'entityName', type: 'text' })),
      label('Type ', select({ id: 'entityType' })),
    ]),
    infoSection('description', 'Description', [label('', textarea({ id: 'entityDescription', rows: 5 }))]),
    infoSection('contract', 'Human-readable contract', [label('', textarea({ id: 'entityHumanContract', rows: 14, placeholder: 'Write the contract once in human language. Machine-readable form is derived downstream from this source.' }), 'contract-field')]),
    infoSection('machine', 'Machine-readable', [h('div', { className: 'machine-status' }, [h('span', { id: 'machineContractStatus', text: 'not generated' }), h('small', { text: 'Derived only. Direction: human-readable → machine-readable.' })])]),
    infoSection('relations', 'Selection / Relations', [h('div', { id: 'selection', text: 'No selection' })]),
  ]);
  const entityEditor = h('aside', { id: 'entityEditor' }, [h('h3', { text: 'Entity' }), h('div', { id: 'entityEditorEmpty', text: 'Select one Entity to edit' }), entityFields]);

  const settings = h('aside', { id: 'settings', hidden: true }, [
    h('h3', { text: 'Camera Defaults' }),
    label('FOV ', [input({ id: 'fov', type: 'range', min: '15', max: '170', value: '60' }), output({ id: 'fovValue', value: '60°', text: '60°' })]),
    label('Move speed ', input({ id: 'moveSpeed', type: 'number', min: '0.1', step: '0.1', value: '6' })),
    label('Mouse sensitivity ', input({ id: 'mouseSensitivity', type: 'number', min: '0.0001', step: '0.0001', value: '0.0025' })),
    label('Wheel zoom speed ', input({ id: 'wheelZoomSpeed', type: 'number', min: '0.01', step: '0.01', value: '0.15' })),
    label('Drag reference speed ', input({ id: 'dragPanSpeed', type: 'number', min: '0.001', step: '0.001', value: '0.01' })),
    button('Set current camera as default', { id: 'setCameraDefault' }),
    button('Reset to default camera', { id: 'resetCamera' }),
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

  const linkTypePopup = dialog({ id: 'linkTypePopup', title: 'Link Type', children: [h('div', { id: 'linkEndpoints', className: 'muted' }), h('div', { id: 'linkTypeButtons', className: 'popup-buttons' }), button('Cancel', { id: 'cancelLink' })] });
  const eventPopup = dialog({ id: 'eventPopup', title: 'Add Event Property', children: [field('Event type', input({ id: 'eventType', type: 'text', value: 'event' })), row([button('Create Event', { id: 'createEvent' }), button('Cancel', { id: 'cancelEvent' })], { className: 'popup-buttons' })] });
  const publishPopup = dialog({ id: 'publishAbstractionPopup', title: 'Publish Abstraction', children: [
    field('ID', input({ id: 'abstractionId', type: 'text', placeholder: 'MY_ABSTRACTION' })),
    field('Name', input({ id: 'abstractionName', type: 'text' })),
    h('small', { className: 'muted', text: 'Publishes canonical semantic source only. Camera and view state are not part of the Abstraction.' }),
    row([button('Publish', { id: 'confirmPublishAbstraction' }), button('Cancel', { id: 'cancelPublishAbstraction' })], { className: 'popup-buttons' }),
  ] });
  const mountPopup = dialog({ id: 'mountAbstractionPopup', title: 'Mount Abstraction', children: [
    h('div', { id: 'mountAbstractionList', className: 'abstraction-list' }),
    h('small', { className: 'muted', text: 'Mount creates a reference Entity. Published source is not copied.' }),
    row([button('Cancel', { id: 'cancelMountAbstraction' })], { className: 'popup-buttons' }),
  ] });

  const selectionBox = h('div', { id: 'selectionBox', hidden: true });
  const help = h('div', { id: 'help', text: 'Double-click Entity: bind lookAt · LMB empty: move reference · RMB: orbit · wheel: zoom · Event: fire causal chain' });

  mount(document.body, [scene, nodeLabels, gizmoLabels, toolbar, rightControls, entityEditor, settings, linkTypePopup, eventPopup, publishPopup, mountPopup, selectionBox, help]);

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
  window.reportStructureError = (error, context = {}) => recordError({ type: context.type ?? 'caught_error', ...normalizeError(error), ...context });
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
  window.StructureErrorLog = errors;
  refreshErrorButton();
})();
