// Workspace lifecycle actions.
import { $, status } from './structure_runtime.js';
import { loadBlankWorkspace, reportUiError } from './ui_controller.js';
import { StartTemplates } from './start_templates.js';

export async function createNewWorkspace() {
  await loadBlankWorkspace();
  await StartTemplates.choose();
  status('new workspace');
}

$('#newWorkspace').onclick = () => createNewWorkspace().catch(reportUiError);
