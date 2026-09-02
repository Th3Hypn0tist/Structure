// Keep persisted Workspace loading distinct from repository projection loading.
// A fresh checkout intentionally has no workspace.json until the user saves one.
import { $, status } from './structure_runtime.js';
import { loadWorkspace, reportUiError } from './ui_controller.js';

function isMissingWorkspace(error) {
  return error instanceof Error && error.message.startsWith('workspace not found:');
}

function installWorkspaceLoadGuard() {
  const load = $('#load');
  load.textContent = 'Load Workspace';
  load.title = 'Load a previously saved Structure workspace';
  load.onclick = () => loadWorkspace().catch(error => {
    if (isMissingWorkspace(error)) {
      status('no saved workspace · use Load Repo to read a repository');
      return;
    }
    reportUiError(error);
  });
}

window.addEventListener('load', installWorkspaceLoadGuard, { once: true });

export const WorkspaceLoadGuard = Object.freeze({ installWorkspaceLoadGuard, isMissingWorkspace });
