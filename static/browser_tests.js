// Browser-native Structure interaction tests and their Settings UI.
// Tests run inside an off-screen same-origin Structure instance so the active
// workspace, selection and camera are never mutated by a test run.
import { SDOM, state, assertWorkspace, nodeMasterSize } from './structure_runtime.js';
import { StructureErrorLog, reportStructureError } from './ui_shell.js';
import { loadStartingScene } from './ui_controller.js';
import {
  canvas, project, pickEntity, selectionCentroid,
} from './scene_view.js';
import { StructureLinkProjection } from './link_projection.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { updateKeyboardCamera } from './scene_interaction.js';

const SESSION_PARAM = 'browser-tests';
const SESSION_VALUE = 'run';
const MESSAGE_TYPE = 'structure-browser-tests';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function equal(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
}

function arraysEqual(actual, expected, message) {
  assert(actual.length === expected.length && actual.every((value, index) => value === expected[index]), `${message}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
}

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const nextFrames = (count = 2) => new Promise(resolve => {
  const step = remaining => requestAnimationFrame(() => remaining <= 1 ? resolve() : step(remaining - 1));
  step(count);
});

async function waitForScene(timeout = 10000) {
  const started = performance.now();
  while (performance.now() - started < timeout) {
    const ready = state.workspace && canvas.width > 0 && canvas.height > 0 && document.querySelector('#status')?.textContent.includes('starter scene loaded');
    if (ready) return;
    await wait(25);
  }
  throw new Error('Structure test session did not finish loading');
}

async function resetScene() {
  state.keys.clear();
  state.orbit = null;
  state.pan = null;
  state.boxSelection = null;
  state.dragAxis = null;
  await loadStartingScene();
  await nextFrames();
}

function entityPoint(entityId) {
  const entity = assertWorkspace().entities.find(item => item.id === entityId);
  if (!entity) throw new Error(`Entity not found: ${entityId}`);
  const point = project(entity.position);
  if (!point) throw new Error(`Entity is behind camera: ${entityId}`);
  const density = devicePixelRatio || 1;
  return { x: point[0] / density, y: point[1] / density };
}

function selectedIds() {
  return [...state.selected].sort();
}

function mouse(target, type, { x, y, button = 0, buttons = 0, ctrlKey = false, shiftKey = false }) {
  target.dispatchEvent(new MouseEvent(type, {
    bubbles: true, cancelable: true, view: window,
    clientX: x, clientY: y, button, buttons, ctrlKey, shiftKey,
  }));
}

function click(point, modifiers = {}) {
  mouse(canvas, 'mousedown', { ...point, buttons: 1, ...modifiers });
  mouse(window, 'mouseup', { ...point, ...modifiers });
}

function emptyCanvasPoint() {
  const rect = canvas.getBoundingClientRect();
  const candidates = [
    [.50, .82], [.35, .78], [.65, .78], [.20, .68], [.80, .68],
    [.50, .62], [.25, .55], [.75, .55],
  ];
  for (const [rx, ry] of candidates) {
    const x = Math.round(rect.left + rect.width * rx);
    const y = Math.round(rect.top + rect.height * ry);
    if (document.elementFromPoint(x, y) === canvas && !pickEntity(x, y)) return { x, y };
  }
  throw new Error('No empty interactive canvas point found');
}

function emptySelectionRect(entityIds) {
  const points = entityIds.map(entityPoint);
  const minX = Math.min(...points.map(point => point.x));
  const maxX = Math.max(...points.map(point => point.x));
  const minY = Math.min(...points.map(point => point.y));
  const maxY = Math.max(...points.map(point => point.y));
  const canvasRect = canvas.getBoundingClientRect();
  const inside = point => point.x >= canvasRect.left && point.x <= canvasRect.right && point.y >= canvasRect.top && point.y <= canvasRect.bottom;
  for (const margin of [70, 90, 120, 150, 180]) {
    const corners = [
      [{ x: minX - margin, y: minY - margin }, { x: maxX + margin, y: maxY + margin }],
      [{ x: maxX + margin, y: minY - margin }, { x: minX - margin, y: maxY + margin }],
      [{ x: minX - margin, y: maxY + margin }, { x: maxX + margin, y: minY - margin }],
      [{ x: maxX + margin, y: maxY + margin }, { x: minX - margin, y: minY - margin }],
    ];
    for (const [rawStart, rawEnd] of corners) {
      const start = { x: Math.round(rawStart.x), y: Math.round(rawStart.y) };
      const end = { x: Math.round(rawEnd.x), y: Math.round(rawEnd.y) };
      const clearance = [-8, 0, 8].every(dx => [-8, 0, 8].every(dy => !pickEntity(start.x + dx, start.y + dy)));
      if (inside(start) && inside(end) && document.elementFromPoint(start.x, start.y) === canvas && clearance) return { start, end };
    }
  }
  throw new Error('No empty selection-box corner found around requested Entities');
}

function cameraSnapshot() {
  const camera = assertWorkspace().camera;
  return { position: [...camera.position], reference: [...camera.reference] };
}

function vectorChanged(before, after, epsilon = 1e-5) {
  return before.some((value, index) => Math.abs(value - after[index]) > epsilon);
}

const tests = [
  {
    name: 'Scene, text and dependency projection',
    run: async () => {
      equal(document.querySelector('#selection').textContent, 'No selection', 'initial selection');
      const links = assertWorkspace().entities.flatMap(owner => owner.properties)
        .filter(property => property.property_type_ref === 'link' && property.value.link_type_ref === 'dependency');
      const slots = StructureLinkProjection.slots();
      assert(links.length > 0, 'starter scene has no dependency links');
      for (const property of links) {
        const direction = StructureLinkProjection.direction(property);
        const source = assertWorkspace().entities.find(entity => entity.id === direction.sourceRef);
        const target = assertWorkspace().entities.find(entity => entity.id === direction.targetRef);
        assert(slots.get(`${property.id}:out`)[1] > source.position[1], `${property.id} source port is not above its dependency`);
        assert(slots.get(`${property.id}:in`)[1] < target.position[1], `${property.id} target port is not below its dependent`);
      }
      const glyphs = StructureRenderBatch.renderer.store.snapshot().glyphs;
      const flags = [];
      for (let offset = 13; offset < glyphs.length; offset += 14) flags.push(glyphs[offset]);
      assert(flags.includes(0), 'surface text glyphs are missing');
      assert(flags.includes(1), 'billboard Entity-name glyphs are missing');
    },
  },
  {
    name: 'Click and modifier selection',
    run: async () => {
      click(entityPoint('JSON_SOURCE'));
      arraysEqual(selectedIds(), ['JSON_SOURCE'], 'single click selection');
      click(entityPoint('CSS_TEMPLATE'), { ctrlKey: true });
      arraysEqual(selectedIds(), ['CSS_TEMPLATE', 'JSON_SOURCE'], 'Ctrl-click add');
      click(entityPoint('CSS_TEMPLATE'), { ctrlKey: true });
      arraysEqual(selectedIds(), ['JSON_SOURCE'], 'Ctrl-click toggle off');
    },
  },
  {
    name: 'Ctrl-drag box selection',
    run: async () => {
      const { start, end } = emptySelectionRect(['JSON_SOURCE', 'CSS_TEMPLATE']);
      mouse(canvas, 'mousedown', { ...start, buttons: 1, ctrlKey: true });
      mouse(window, 'mousemove', { ...end, buttons: 1, ctrlKey: true });
      const overlay = document.querySelector('#selectionBox');
      assert(!overlay.hidden && overlay.style.display === 'block', 'selection box overlay is not visible while dragging');
      mouse(window, 'mouseup', { ...end, ctrlKey: true });
      arraysEqual(selectedIds(), ['CSS_TEMPLATE', 'JSON_SOURCE'], 'box selection result');
      equal(document.querySelector('#status').textContent, 'box toggled 2 nodes', 'box selection status');
      assert(overlay.hidden, 'selection box overlay remains visible after release');
    },
  },
  {
    name: 'Orbit, pan, wheel and keyboard camera controls',
    run: async () => {
      const point = emptyCanvasPoint();
      const beforeOrbit = cameraSnapshot();
      mouse(canvas, 'mousedown', { ...point, button: 2, buttons: 2 });
      mouse(window, 'mousemove', { x: point.x + 90, y: point.y - 55, button: 2, buttons: 2 });
      mouse(window, 'mouseup', { x: point.x + 90, y: point.y - 55, button: 2 });
      const afterOrbit = cameraSnapshot();
      assert(vectorChanged(beforeOrbit.position, afterOrbit.position), 'orbit did not move camera');

      mouse(canvas, 'mousedown', { ...point, buttons: 1 });
      mouse(window, 'mousemove', { x: point.x + 80, y: point.y + 35, buttons: 1 });
      mouse(window, 'mouseup', { x: point.x + 80, y: point.y + 35 });
      const afterPan = cameraSnapshot();
      assert(vectorChanged(afterOrbit.reference, afterPan.reference), 'pan did not move camera reference');

      canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 600, clientX: point.x, clientY: point.y }));
      const afterWheel = cameraSnapshot();
      assert(vectorChanged(afterPan.position, afterWheel.position), 'wheel did not zoom camera');

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));
      assert(state.keys.has('w'), 'W keydown was not registered');
      updateKeyboardCamera(.05);
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true }));
      assert(!state.keys.has('w'), 'W keyup was not registered');
      assert(vectorChanged(afterWheel.position, cameraSnapshot().position), 'W key did not move camera');
    },
  },
  {
    name: 'X gizmo drag',
    run: async () => {
      click(entityPoint('RENDERER'));
      arraysEqual(selectedIds(), ['RENDERER'], 'gizmo test selection');
      const center = selectionCentroid();
      const length = 1.7 * Math.max(.75, nodeMasterSize());
      const origin = project(center);
      const tip = project([center[0] + length, center[1], center[2]]);
      const density = devicePixelRatio || 1;
      const dx = (tip[0] - origin[0]) / density;
      const dy = (tip[1] - origin[1]) / density;
      const magnitude = Math.hypot(dx, dy);
      const start = { x: (origin[0] + (tip[0] - origin[0]) * .72) / density, y: (origin[1] + (tip[1] - origin[1]) * .72) / density };
      const end = { x: start.x + dx / magnitude * 140, y: start.y + dy / magnitude * 140 };
      const entity = assertWorkspace().entities.find(item => item.id === 'RENDERER');
      const before = [...entity.position];
      mouse(canvas, 'mousedown', { ...start, buttons: 1 });
      mouse(window, 'mousemove', { ...end, buttons: 1 });
      mouse(window, 'mouseup', end);
      assert(entity.position[0] !== before[0], 'X gizmo did not move Entity on X');
      equal(entity.position[1], before[1], 'X gizmo changed Y');
      equal(entity.position[2], before[2], 'X gizmo changed Z');
    },
  },
];

async function runBrowserTests(onResult = () => {}) {
  const results = [];
  const startedAt = performance.now();
  for (const test of tests) {
    const testStartedAt = performance.now();
    try {
      await resetScene();
      const errorsBefore = StructureErrorLog.length;
      await test.run();
      equal(StructureErrorLog.length, errorsBefore, 'browser error log changed during test');
      const result = { name: test.name, passed: true, durationMs: Math.round(performance.now() - testStartedAt) };
      results.push(result);
      onResult(result);
    } catch (error) {
      const result = { name: test.name, passed: false, durationMs: Math.round(performance.now() - testStartedAt), error: error.stack || error.message || String(error) };
      results.push(result);
      onResult(result);
    }
  }
  return {
    passed: results.every(result => result.passed),
    passedCount: results.filter(result => result.passed).length,
    totalCount: results.length,
    durationMs: Math.round(performance.now() - startedAt),
    results,
  };
}

function renderResult(root, result) {
  const mark = result.passed ? 'PASS' : 'FAIL';
  const row = SDOM.h('div', { className: `browser-test-result ${result.passed ? 'passed' : 'failed'}` }, [
    SDOM.h('b', { text: mark }),
    SDOM.h('span', { text: result.name }),
    SDOM.h('small', { text: `${result.durationMs} ms` }),
    result.error ? SDOM.h('pre', { text: result.error }) : null,
  ]);
  SDOM.mount(root, row);
}

function installPanel() {
  if (document.querySelector('#browserTestsSettings')) return;
  const settings = document.querySelector('#settings');
  if (!settings) throw new Error('Browser tests require Settings');
  const run = SDOM.button('RUN BROWSER TESTS', { id: 'runBrowserTests' });
  const body = SDOM.h('div', { className: 'browser-tests-settings-body' }, [
    run,
    SDOM.h('small', { className: 'muted', text: 'Runs interaction tests in an isolated Structure instance using this browser.' }),
  ]);
  const details = SDOM.h('details', { id: 'browserTestsSettings' }, [SDOM.h('summary', { text: 'Browser tests' }), body]);
  const results = SDOM.h('div', { id: 'browserTestResults', className: 'browser-test-results', attrs: { 'aria-live': 'polite' } });
  const summary = SDOM.h('div', { id: 'browserTestSummary', className: 'browser-test-summary', text: 'Not run' });
  const close = SDOM.button('CLOSE', { id: 'closeBrowserTests' });
  const dialog = SDOM.dialog({ id: 'browserTestsDialog', title: 'Browser tests', className: 'browser-tests-dialog-card', children: [summary, results, close] });
  SDOM.mount(settings, [SDOM.h('hr'), details]);
  SDOM.mount(document.body, dialog);
  close.addEventListener('click', () => { dialog.hidden = true; });
  run.addEventListener('click', () => {
    dialog.hidden = false;
    run.disabled = true;
    summary.className = 'browser-test-summary running';
    summary.textContent = 'Running browser tests…';
    SDOM.replace(results);
    const frame = SDOM.h('iframe', { className: 'browser-test-frame', title: 'Isolated Structure browser test session' });
    SDOM.mount(document.body, frame);
    let timeout;
    const finish = report => {
      clearTimeout(timeout);
      window.removeEventListener('message', receive);
      frame.remove();
      run.disabled = false;
      summary.className = `browser-test-summary ${report.passed ? 'passed' : 'failed'}`;
      summary.textContent = `${report.passedCount}/${report.totalCount} passed · ${report.durationMs} ms`;
    };
    const receive = event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== MESSAGE_TYPE) return;
      if (event.data.event === 'result') renderResult(results, event.data.result);
      if (event.data.event === 'complete') finish(event.data.report);
      if (event.data.event === 'fatal') {
        renderResult(results, { name: 'Browser test runner', passed: false, durationMs: 0, error: event.data.error });
        finish({ passed: false, passedCount: 0, totalCount: tests.length, durationMs: 0 });
      }
    };
    window.addEventListener('message', receive);
    timeout = setTimeout(() => {
      renderResult(results, { name: 'Browser test runner', passed: false, durationMs: 45000, error: 'Test session timed out' });
      finish({ passed: false, passedCount: 0, totalCount: tests.length, durationMs: 45000 });
    }, 45000);
    frame.src = `/?${SESSION_PARAM}=${SESSION_VALUE}&run=${Date.now()}`;
  });
}

async function runTestSession() {
  try {
    await waitForScene();
    const report = await runBrowserTests(result => window.parent.postMessage({ type: MESSAGE_TYPE, event: 'result', result }, location.origin));
    document.body.dataset.browserTests = report.passed ? 'passed' : 'failed';
    window.parent.postMessage({ type: MESSAGE_TYPE, event: 'complete', report }, location.origin);
  } catch (error) {
    document.body.dataset.browserTests = 'failed';
    window.parent.postMessage({ type: MESSAGE_TYPE, event: 'fatal', error: error.stack || error.message || String(error) }, location.origin);
  }
}

const isTestSession = new URLSearchParams(location.search).get(SESSION_PARAM) === SESSION_VALUE;
if (isTestSession) window.addEventListener('load', () => runTestSession().catch(error => reportStructureError(error, { type: 'browser_test_runner' })), { once: true });
else if (document.readyState === 'loading') window.addEventListener('load', installPanel, { once: true });
else installPanel();

export const StructureBrowserTests = Object.freeze({ tests: tests.map(test => test.name), runBrowserTests, installPanel });
