// Read-only control for drawing Structure's own canonical pipeline contract.
import {
  SDOM, $, status, fetchJson,
  installProjectionModel, projectionModel, clearProjectionModel,
} from './structure_runtime.js';
import { Drawing } from './drawing.js';
import { directDrawingBackend } from './scene_view.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { SelfProjectionScene } from './self_projection_scene.js';
import { reportStructureError } from './ui_shell.js';

const PIPELINE_SCOPE = 'pipeline';
let active = false;

function scopedPipelineProjection(model) {
  if (!model || model.kind !== 'structure_self_projection_model') {
    throw new Error('contract projection endpoint returned an invalid self projection model');
  }
  const documents = model.documents.filter(item => item.scope === PIPELINE_SCOPE);
  if (documents.length !== 1) {
    throw new Error(`expected exactly one ${PIPELINE_SCOPE} contract projection; got ${documents.length}`);
  }
  const nodes = model.nodes
    .filter(item => item.scope === PIPELINE_SCOPE)
    .map(item => ({
      ...item,
      layout_slot: { ...item.layout_slot, group: 0 },
    }));
  const nodeRefs = new Set(nodes.map(item => `${item.canonical_ref.contract_ref}:${item.canonical_ref.local_ref}`));
  const links = model.links.filter(item => {
    if (item.scope !== PIPELINE_SCOPE || item.link_type_ref !== 'dependency') return false;
    const source = `${item.source_canonical_ref.contract_ref}:${item.source_canonical_ref.local_ref}`;
    const target = `${item.target_canonical_ref.contract_ref}:${item.target_canonical_ref.local_ref}`;
    return nodeRefs.has(source) && nodeRefs.has(target);
  });
  return {
    ...model,
    documents,
    nodes,
    properties: model.properties.filter(item => item.scope === PIPELINE_SCOPE),
    links,
    runtime_state: {
      selection: [],
      hover: null,
      filters: {},
      collapse: {},
    },
  };
}

function enablePipelineBackend() {
  Drawing.setBackend(directDrawingBackend);
  StructureRenderPipeline.setBackend('contract-pipeline', () => {
    const model = projectionModel();
    if (!model) throw new Error('contract pipeline projection is not installed');
    return SelfProjectionScene.drawProjectionModel(model);
  });
}

function restoreWorkspaceBackend() {
  clearProjectionModel();
  Drawing.setBackend(StructureRenderBatch.drawing);
  StructureRenderBatch.invalidate('contract_pipeline_exit');
  StructureRenderPipeline.setBackend('s3d-batch', StructureRenderBatch.backend);
}

async function showPipeline() {
  const payload = await fetchJson('/api/contracts/projection');
  const model = scopedPipelineProjection(payload.projection);
  installProjectionModel(model);
  enablePipelineBackend();
  active = true;
  button.textContent = 'Workspace';
  status('Structure canonicalization pipeline');
}

function hidePipeline() {
  restoreWorkspaceBackend();
  active = false;
  button.textContent = 'Pipeline';
  status('workspace view');
}

const button = SDOM.button('Pipeline', {
  id: 'contractPipeline',
  title: 'Show the canonical Code → StructureTree → Solver → CW round-trip pipeline',
});
$('#toolbar').insertBefore(button, $('#status'));
button.onclick = () => {
  if (active) {
    hidePipeline();
    return;
  }
  showPipeline().catch(error => {
    restoreWorkspaceBackend();
    active = false;
    button.textContent = 'Pipeline';
    reportStructureError(error, { type: 'contract_pipeline' });
    status(`error: ${error.message}`);
  });
};

export const ContractProjectionControls = Object.freeze({
  scopedPipelineProjection,
  showPipeline,
  hidePipeline,
  isActive: () => active,
});
