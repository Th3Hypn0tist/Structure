// Workspace lifecycle actions.
import { $, status } from './structure_runtime.js';
import { loadStartingScene, reportUiError } from './ui_controller.js';
import { StartTemplates } from './start_templates.js';

export async function createNewWorkspace() {
  await loadStartingScene();
  await StartTemplates.choose();
  status('new workspace');
}

$('#newWorkspace').onclick = () => createNewWorkspace().catch(reportUiError);
