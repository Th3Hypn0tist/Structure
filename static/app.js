// Structure host bootstrap. Feature ownership lives in focused modules.
import { bindUi, loadStartingScene, reportUiError } from './ui_controller.js';
import { tick } from './scene_interaction.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StartTemplates } from './start_templates.js';

window.addEventListener('load', async () => {
  try {
    bindUi();
    await loadStartingScene();
    await StartTemplates.choose();
    StructureRenderPipeline.start();
    requestAnimationFrame(tick);
  } catch (error) {
    reportUiError(error);
  }
}, { once: true });
