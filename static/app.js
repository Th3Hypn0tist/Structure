// Structure host bootstrap. Feature ownership lives in focused modules.
import { bindUi, loadStartingScene, reportUiError } from './ui_controller.js';
import { tick } from './scene_interaction.js';
import { StructureRenderPipeline } from './render_pipeline.js';

window.addEventListener('load', async () => {
  try {
    bindUi();
    await loadStartingScene();
    StructureRenderPipeline.start();
    requestAnimationFrame(tick);
  } catch (error) {
    reportUiError(error);
  }
}, { once: true });
