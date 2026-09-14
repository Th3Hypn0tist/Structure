// Transient playback overlay for CW causal routes.
// Geometry is reused from the canonical projection renderer; no parallel relation model is created.
import { Drawing } from './drawing.js';
import { service } from './structure_runtime.js';
import { StructureRenderPipeline } from './render_pipeline.js';
import { RepositoryProjectionRenderer } from './repository_projection_renderer.js';
import { ProjectionLanguage } from './projection_language.js';

function clamp01(value) { return Math.max(0, Math.min(1, value)); }
function pointAlong(start, end, progress) {
  return start.map((value, axis) => value + (end[axis] - value) * progress);
}
function activeScheduleProgress(schedule, elapsed) {
  if (!schedule || elapsed < schedule.start || elapsed > schedule.effectEnd) return null;
  if (schedule.arrival <= schedule.start) return 1;
  return clamp01((elapsed - schedule.start) / (schedule.arrival - schedule.start));
}
function activeRenderScene() {
  const causal = service('causal', false);
  if (!causal?.state?.graph || !causal.state.schedules || !causal.state.activeSourceId) return null;
  const host = service('workspaceSources', false);
  const scenes = host?.sourceScenes?.() || [];
  const sourceScenes = scenes.filter(scene => scene.source_id === causal.state.activeSourceId);
  const scene = causal.state.activeProjectionInstanceId
    ? sourceScenes.find(item => item.projection_instance_id === causal.state.activeProjectionInstanceId)
    : sourceScenes[0];
  return scene ? { causal, scene } : null;
}
function drawCausalPlayback() {
  const active = activeRenderScene();
  if (!active) return;
  const playback = service('playback', false);
  if (!playback?.state?.startedAt) return;
  const elapsed = playback.elapsed();
  const render = RepositoryProjectionRenderer.buildRenderState(active.scene);
  const linksByCanonicalRef = new Map(
    render.links
      .filter(link => typeof link.canonical_property_ref === 'string' && link.start && link.end)
      .map(link => [link.canonical_property_ref, link]),
  );
  const radius = ProjectionLanguage.structuralFlowRadius() * 1.55;
  for (const edge of active.causal.state.graph.edges) {
    const schedule = active.causal.state.schedules.get(edge.id);
    const progress = activeScheduleProgress(schedule, elapsed);
    if (progress === null) continue;
    const link = linksByCanonicalRef.get(edge.id);
    if (!link) continue;
    const endpoint = pointAlong(link.start, link.end, progress);
    const color = ProjectionLanguage.linkTypeRgb(link.link_kind, 'flow', link.ruleset_ref || null);
    Drawing.line(link.start, endpoint, color);
    Drawing.box(endpoint, [radius, radius, radius], color);
  }
}

StructureRenderPipeline.addPass('cw-causal-playback', drawCausalPlayback, 120);

export const CWCausalRenderer = Object.freeze({
  activeScheduleProgress,
  pointAlong,
  drawCausalPlayback,
});
