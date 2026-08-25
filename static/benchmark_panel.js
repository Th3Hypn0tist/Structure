// Settings integration for the real Structure high-density benchmark.
import { SDOM } from './webgui/sdom.js';
import { StructureBenchmark } from './structure_benchmark.js';
import { StructureFrameRateLimit } from './frame_rate_limit.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { reportStructureError } from './ui_shell.js';

const state = { enabled: false, nodes: 1000, metricsFrame: 0, previousFpsLimit: null };

function metricsText() {
  const metric = StructureBenchmark.metricsSnapshot();
  const batch = StructureRenderBatch.stats();
  const residency = StructureRenderBatch.residency();
  const memory = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MB` : 'n/a';
  const uploadBytes = Number(batch.uploadBytes ?? 0);
  return [
    'STRUCTURE BENCHMARK',
    `nodes         ${metric.nodes.toLocaleString()}`,
    `entities      ${metric.entities.toLocaleString()}`,
    `canonical links ${metric.links.toLocaleString()}`,
    `active traces ${metric.traces}`,
    `fps           ${metric.fps.toFixed(1)}`,
    `avg frame     ${metric.avg_ms.toFixed(2)} ms`,
    `p95 frame     ${metric.p95_ms.toFixed(2)} ms`,
    `p99 frame     ${metric.p99_ms.toFixed(2)} ms`,
    `render CPU    ${metric.render_ms.toFixed(2)} ms`,
    `draw calls    ${batch.drawCalls ?? metric.draw_calls}`,
    `buffer uploads ${batch.uploads ?? metric.uploads}`,
    `upload bytes  ${uploadBytes.toLocaleString()}`,
    `GPU resident  ${batch.resident ? 'YES' : 'NO'}`,
    `resident compiles ${residency.residentCompiles ?? 0}`,
    `resident frames ${residency.residentFrames ?? 0}`,
    `resident reason ${residency.reason ?? 'n/a'}`,
    `workspace build ${metric.build_ms.toFixed(1)} ms`,
    'benchmark cap Display',
    `JS heap       ${memory}`,
    '',
    'Target: camera-only = 0 uploads/frame.',
  ].join('\n');
}
function updateMetrics() {
  if (!state.enabled) return;
  const output = document.querySelector('#structureBenchmarkMetrics');
  if (output) output.textContent = metricsText();
  state.metricsFrame = requestAnimationFrame(updateMetrics);
}
function setNodes(raw) {
  const normalized = StructureBenchmark.setNodeCount(raw);
  state.nodes = normalized;
  const slider = document.querySelector('#s3dBenchmarkNodes');
  const output = document.querySelector('#s3dBenchmarkNodeCount');
  if (slider) slider.value = String(normalized);
  if (output) output.textContent = normalized.toLocaleString();
}
function enableBenchmarkCapacityMode() {
  if (state.previousFpsLimit === null) state.previousFpsLimit = StructureFrameRateLimit.get();
  StructureFrameRateLimit.set(0);
}
function restoreUserFrameRateLimit() {
  if (state.previousFpsLimit === null) return;
  StructureFrameRateLimit.set(state.previousFpsLimit);
  state.previousFpsLimit = null;
}
function showBuildProgress(info) {
  const wrap = document.querySelector('#benchmarkBuildProgress');
  const bar = document.querySelector('#benchmarkBuildBar');
  const text = document.querySelector('#benchmarkBuildText');
  if (!wrap || !bar || !text) return;
  wrap.hidden = false;
  bar.value = info.percent;
  text.textContent = `${info.phase} · ${Math.round(info.percent)}%`;
}
function hideBuildProgress() {
  const wrap = document.querySelector('#benchmarkBuildProgress');
  if (wrap) wrap.hidden = true;
}
async function setEnabled(enabled) {
  const toggle = document.querySelector('#s3dBenchmarkEnabled');
  const metrics = document.querySelector('#structureBenchmarkMetrics');
  const nodes = document.querySelector('#s3dBenchmarkNodes');
  const fire = document.querySelector('#structureBenchmarkFire');
  if (!toggle || !metrics || !nodes || !fire) return;
  const next = Boolean(enabled);
  if (!next) {
    state.enabled = false;
    toggle.checked = false;
    toggle.disabled = false;
    nodes.disabled = false;
    fire.disabled = true;
    cancelAnimationFrame(state.metricsFrame);
    state.metricsFrame = 0;
    StructureBenchmark.deactivate();
    restoreUserFrameRateLimit();
    hideBuildProgress();
    metrics.hidden = true;
    return;
  }
  if (state.enabled || StructureBenchmark.state.building) return;
  toggle.checked = true;
  toggle.disabled = true;
  nodes.disabled = true;
  fire.disabled = true;
  metrics.hidden = true;
  showBuildProgress({ phase: 'Preparing benchmark', percent: 0 });
  try {
    await StructureBenchmark.activate(state.nodes, showBuildProgress);
    enableBenchmarkCapacityMode();
    state.enabled = true;
    metrics.hidden = false;
    hideBuildProgress();
    fire.disabled = false;
    cancelAnimationFrame(state.metricsFrame);
    updateMetrics();
  } catch (error) {
    state.enabled = false;
    toggle.checked = false;
    hideBuildProgress();
    restoreUserFrameRateLimit();
    reportStructureError(error, { type: 'benchmark_build' });
    throw error;
  } finally {
    toggle.disabled = false;
    nodes.disabled = false;
  }
}
function install() {
  if (document.querySelector('#s3dBenchmarkSettings')) return;
  const settings = document.querySelector('#settings');
  if (!settings) throw new Error('Structure benchmark requires Settings');
  const metrics = SDOM.h('pre', { id: 'structureBenchmarkMetrics', className: 'structure-benchmark-metrics', hidden: true, attrs: { 'aria-live': 'polite' }, text: 'benchmark stopped' });
  SDOM.mount(document.body, metrics);
  const enable = SDOM.input({ id: 's3dBenchmarkEnabled', type: 'checkbox' });
  const nodes = SDOM.input({ id: 's3dBenchmarkNodes', type: 'range', min: '100', max: '20000', step: '100', value: String(state.nodes) });
  const nodeCount = SDOM.h('output', { id: 's3dBenchmarkNodeCount', text: state.nodes.toLocaleString() });
  const progressBar = SDOM.h('progress', { id: 'benchmarkBuildBar', max: '100', value: '0' });
  const progressText = SDOM.h('small', { id: 'benchmarkBuildText', className: 'muted', text: 'Preparing benchmark' });
  const progressWrap = SDOM.h('div', { id: 'benchmarkBuildProgress', className: 'benchmark-build-progress', hidden: true }, [progressBar, progressText]);
  const fire = SDOM.button('FIRE TRIGGER EVENT', { id: 'structureBenchmarkFire', disabled: true });
  const body = SDOM.h('div', { className: 'benchmark-settings-body' }, [
    SDOM.h('label', {}, [enable, ' Run real Structure benchmark']),
    SDOM.h('label', {}, ['Nodes ', nodes, ' ', nodeCount]),
    progressWrap,
    fire,
    SDOM.h('small', { className: 'muted', text: 'Benchmark workspace is generated in chunks so large tests do not block the tab. Rendering starts only after the workspace is complete.' }),
  ]);
  const details = SDOM.h('details', { id: 's3dBenchmarkSettings' }, [SDOM.h('summary', { text: 'S3D Benchmark' }), body]);
  SDOM.mount(settings, [SDOM.h('hr'), details]);
  enable.addEventListener('change', () => setEnabled(enable.checked).catch(error => reportStructureError(error, { type: 'benchmark_toggle' })));
  nodes.addEventListener('change', () => setNodes(nodes.value));
  fire.addEventListener('click', () => StructureBenchmark.fire());
}

export const S3DBenchmarkSettings = Object.freeze({ state, setEnabled, setNodes, install });
if (document.readyState === 'loading') window.addEventListener('load', install, { once: true });
else install();
