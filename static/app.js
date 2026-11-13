// Structure host bootstrap. Feature ownership lives in focused modules.
import { bindUi, loadBlankWorkspace, reportUiError } from './ui_controller.js';
import { tick } from './scene_interaction.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StartTemplates } from './start_templates.js';

// The embedded S3D surface is a renderer of an already-mounted CW source.
// It is not a second Structure application and must not ask for a workspace.
const embedded=new URLSearchParams(location.search).get('embedded')==='1';
if(embedded)document.body.classList.add('structure-embedded-scene');

window.addEventListener('load', async () => {
  try {
    bindUi();
    await loadBlankWorkspace();
    if(!embedded)await StartTemplates.choose();
    StructureRenderPipeline.start();
    requestAnimationFrame(tick);
  } catch (error) {
    reportUiError(error);
  }
}, { once: true });
