import { SDOM, state, status, fetchJson, assertWorkspace, clearSelection } from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';

function resetForNewStart() {
  const workspace = assertWorkspace();
  workspace.sources = [];
  workspace.projections = [];
  clearSelection();
  state.lookAtEntityId = null;
  state.hovered = null;
  state.selectedProjectionIds.clear();
  state.selectedProjectionPositions.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  WorkspaceSources.resetTransientSourcesForWorkspace(workspace);
}

async function loadTemplate(templateId) {
  resetForNewStart();
  status(`loading start template ${templateId}`);
  const payload = await fetchJson('/api/start-templates/load', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ template: templateId }),
  });
  WorkspaceSources.mountProjectionSource(payload.source, payload.projection);
  status(`start template loaded: ${templateId}`);
  return { kind: 'template', template: templateId };
}

function templateDialog(templates, resolve, reject) {
  const list = SDOM.h('div', { className: 'start-template-list' });
  const dialog = SDOM.dialog({
    id: 'startTemplateDialog',
    title: 'Start',
    children: [
      SDOM.h('small', { className: 'muted', text: 'Choose a self-contained CW package from StartTemplate.' }),
      list,
    ],
  });
  dialog.hidden = false;

  const close = () => dialog.remove();
  for (const template of templates) {
    list.appendChild(SDOM.button(template.name, {
      className: 'start-template-choice',
      dataset: { templateId: template.id },
      on: { click: async () => {
        try {
          const result = await loadTemplate(template.id);
          close();
          resolve(result);
        } catch (error) {
          close();
          reject(error);
        }
      } },
    }));
  }

  document.body.appendChild(dialog);
}

async function chooseStartTemplate() {
  const payload = await fetchJson('/api/start-templates');
  const templates = Array.isArray(payload.templates) ? payload.templates : [];
  if (!templates.length) throw new Error('Structure requires at least one self-contained CW package in StartTemplate');
  return new Promise((resolve, reject) => templateDialog(templates, resolve, reject));
}

export const StartTemplates = Object.freeze({ choose: chooseStartTemplate, load: loadTemplate });
