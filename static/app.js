// Structure host bootstrap. Feature ownership lives in focused modules.
import './readiness_runtime.js';
import { bindUi, loadStartingScene, reportUiError } from './ui_controller.js';
import { tick } from './scene_interaction.js';

window.addEventListener('load', async () => {
  try {
    bindUi();
    await loadStartingScene();
    requestAnimationFrame(tick);
  } catch (error) {
    reportUiError(error);
  }
}, { once: true });
