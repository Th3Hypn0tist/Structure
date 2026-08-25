// Structure adapter for the generic S3D playback clock.
// Timing remains transient view/runtime configuration and never changes canonical semantics.
// /static/3d/renderer.js is loaded by the native S3D module graph, not dynamically here.

const PLAYBACK_DEFAULTS = Object.freeze({
  event_activation_duration: 0.30,
  effect_travel_duration: 1.20,
  target_effect_duration: 0.30,
  next_event_delay: 0.20,
  branch_delay: 0.10,
  completion_hold: 0.50,
  fade_out_duration: 0.35,
  playback_speed: 1.00,
});

if (!window.S3D?.Playback) throw new Error('S3D Playback library must load before Structure playback adapter');
if (!window.S3D?.Renderer) throw new Error('S3D Renderer module must load before Structure playback adapter');
if (!window.SDOM) throw new Error('SDOM must load before Structure playback adapter');
const playbackUi = () => window.SDOM;

function playbackNumber(field) {
  if (!ws) return PLAYBACK_DEFAULTS[field];
  const settings = eventSettings();
  const raw = settings[field];
  const value = raw === undefined ? PLAYBACK_DEFAULTS[field] : Number(raw);
  if (!Number.isFinite(value)) throw new Error(`settings.event_playback.${field} must be numeric`);
  if (field === 'playback_speed') {
    if (value <= 0) throw new Error('settings.event_playback.playback_speed must be positive');
  } else if (value < 0) {
    throw new Error(`settings.event_playback.${field} must be non-negative`);
  }
  return value;
}

const playbackClock = new window.S3D.Playback({ speed: () => playbackNumber('playback_speed') });
const playbackRuntime = playbackClock.state;

function playbackTimingMs() {
  return {
    activation: playbackNumber('event_activation_duration') * 1000,
    travel: playbackNumber('effect_travel_duration') * 1000,
    target: playbackNumber('target_effect_duration') * 1000,
    next: playbackNumber('next_event_delay') * 1000,
    branch: playbackNumber('branch_delay') * 1000,
    hold: playbackNumber('completion_hold') * 1000,
    fade: playbackNumber('fade_out_duration') * 1000,
  };
}
function playbackElapsed(now = performance.now()) { return playbackClock.elapsed(now); }
function startPlayback(now = performance.now()) { playbackClock.start(now); syncPlaybackButtons(); }
function resetPlayback() { playbackClock.reset(); syncPlaybackButtons(); }
function setPlaybackPaused(paused, now = performance.now()) { playbackClock.pause(paused, now); syncPlaybackButtons(); }
function togglePlaybackPause() { playbackClock.togglePause(); syncPlaybackButtons(); }
function normalizePlaybackBoundaries(values) { return window.S3D.normalizePlaybackBoundaries(values); }
function stepPlayback() {
  if (!playbackRuntime.startedAt) return;
  playbackClock.step();
  syncPlaybackButtons();
}
function setPlaybackBoundaryProvider(provider) { playbackClock.setBoundaryProvider(provider); }

function syncPlaybackSpeedControl() {
  const input = document.querySelector('#playbackSpeed');
  const output = document.querySelector('#playbackSpeedValue');
  if (!input || !output) return;
  const value = playbackNumber('playback_speed');
  input.value = String(value);
  output.value = `${value.toFixed(2)}×`;
  output.textContent = `${value.toFixed(2)}×`;
}

function installPlaybackControls() {
  const right = document.querySelector('#rightControls');
  if (!right || document.querySelector('#playbackPause')) return;

  const ui = playbackUi();
  const reset = document.querySelector('#resetEvents');
  const speedInput = ui.input({
    id: 'playbackSpeed', type: 'range', min: '0.10', max: '4.00', step: '0.05',
    value: String(PLAYBACK_DEFAULTS.playback_speed),
  });
  const speedValue = ui.h('output', { id: 'playbackSpeedValue', value: '1.00×', text: '1.00×' });
  const speed = ui.h('label', { className: 'node-size-control playback-speed-control' }, [
    ui.h('span', { text: 'SPEED' }), speedInput, speedValue,
  ]);
  const pause = ui.button('PAUSE', { id: 'playbackPause' });
  const step = ui.button('STEP', { id: 'playbackStep' });
  const body = ui.h('div', { className: 'right-control-body' }, [speed, pause, step]);
  const group = ui.h('details', { className: 'right-control-group', open: true }, [ui.h('summary', { text: 'PLAYBACK' }), body]);

  speedInput.addEventListener('input', () => {
    if (!ws) return;
    const value = Number(speedInput.value);
    if (!Number.isFinite(value) || value <= 0) {
      syncPlaybackSpeedControl();
      return;
    }
    eventSettings().playback_speed = value;
    speedValue.value = `${value.toFixed(2)}×`;
    speedValue.textContent = `${value.toFixed(2)}×`;
  });

  if (reset) {
    right.insertBefore(group, reset);
    body.append(reset);
  } else {
    right.appendChild(group);
  }

  pause.addEventListener('click', togglePlaybackPause);
  step.addEventListener('click', stepPlayback);
  syncPlaybackSpeedControl();
}
function syncPlaybackButtons() {
  const pause = document.querySelector('#playbackPause');
  const step = document.querySelector('#playbackStep');
  if (!pause || !step) return;
  pause.textContent = playbackRuntime.paused ? 'RESUME' : 'PAUSE';
  pause.disabled = !playbackRuntime.startedAt;
  step.disabled = !playbackRuntime.startedAt;
  pause.classList.toggle('active', playbackRuntime.paused);
}

function installPlaybackTimingControls() {
  const settingsPanel = document.querySelector('#settings');
  if (!settingsPanel || document.querySelector('#eventActivationDuration')) return;
  const ui = playbackUi();
  const fields = [
    ['event_activation_duration', 'eventActivationDuration', 'Event activation (s)'],
    ['target_effect_duration', 'targetEffectDuration', 'Target effect (s)'],
    ['next_event_delay', 'nextEventDelay', 'Next Event delay (s)'],
    ['branch_delay', 'branchDelay', 'Branch delay (s)'],
    ['completion_hold', 'completionHold', 'Completion hold (s)'],
    ['fade_out_duration', 'fadeOutDuration', 'Fade out (s)'],
  ];
  for (const [field, id, label] of fields) {
    const input = ui.input({ id, type: 'number', min: '0', step: '0.05', value: String(PLAYBACK_DEFAULTS[field]) });
    input.addEventListener('change', () => {
      if (!ws) return;
      const value = Number(input.value);
      if (!Number.isFinite(value) || value < 0) {
        input.value = String(playbackNumber(field));
        return;
      }
      eventSettings()[field] = value;
    });
    settingsPanel.appendChild(ui.h('label', {}, [`${label} `, input]));
  }
  const existingActive = document.querySelector('#activeLinkSpeed');
  if (existingActive) existingActive.closest('label').firstChild.textContent = 'Active flow speed ';
}
function syncPlaybackTimingControls() {
  if (!ws) return;
  const fields = {
    eventActivationDuration: 'event_activation_duration',
    targetEffectDuration: 'target_effect_duration',
    nextEventDelay: 'next_event_delay',
    branchDelay: 'branch_delay',
    completionHold: 'completion_hold',
    fadeOutDuration: 'fade_out_duration',
  };
  for (const [id, field] of Object.entries(fields)) {
    const input = document.querySelector(`#${id}`);
    if (input) input.value = String(playbackNumber(field));
  }
  syncPlaybackSpeedControl();
}

window.StructurePlayback = Object.freeze({
  state: playbackRuntime,
  clock: playbackClock,
  defaults: PLAYBACK_DEFAULTS,
  elapsed: playbackElapsed,
  timingMs: playbackTimingMs,
  start: startPlayback,
  reset: resetPlayback,
  pause: setPlaybackPaused,
  togglePause: togglePlaybackPause,
  step: stepPlayback,
  setBoundaryProvider: setPlaybackBoundaryProvider,
  syncControls: syncPlaybackTimingControls,
});

const syncSettingsBeforePlayback = syncSettings;
syncSettings = function syncSettingsWithPlayback() {
  syncSettingsBeforePlayback();
  syncPlaybackTimingControls();
  syncPlaybackButtons();
};

function loadStructureScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}
async function bootstrapStructureS3DProjection() {
  if (!window.StructureS3D) {
    await loadStructureScript('/static/structure_s3d_adapter.js');
  }
  if (!window.StructureCausalPerf) {
    await loadStructureScript('/static/causal_perf.js');
  }
  if (!window.StructureFrameCache) {
    await loadStructureScript('/static/structure_frame_cache.js');
  }
  if (!window.StructureRenderBatch) {
    await loadStructureScript('/static/3d/render_store.js');
    await loadStructureScript('/static/3d/webgl_batch_renderer.js');
    await loadStructureScript('/static/3d/text_camera_baseline.js');
    await loadStructureScript('/static/3d/persistent_gpu.js');
    await loadStructureScript('/static/structure_render_batch.js');
  }
  if (!window.StructureInteractionPerf) {
    await loadStructureScript('/static/structure_interaction_perf.js');
  }
  if (!window.StructureFrameRateLimit) {
    await loadStructureScript('/static/frame_rate_limit.js');
  }
  if (!window.S3DBenchmarkSettings) {
    await loadStructureScript('/static/3d/benchmark.js');
    await loadStructureScript('/static/structure_benchmark.js');
    await loadStructureScript('/static/3d/benchmark_panel.js');
  }
}

window.addEventListener('load', () => {
  installPlaybackControls();
  installPlaybackTimingControls();
  syncPlaybackTimingControls();
  syncPlaybackButtons();
  bootstrapStructureS3DProjection().catch(error => window.reportStructureError?.(error, { type: 's3d_bootstrap' }));
});
