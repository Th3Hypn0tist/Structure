// Flowchart-specific simulation/runtime capability.

import { FloatingGraphRuntime } from '../../core/floating_graph_runtime.js';

export const FlowchartRuntime = Object.freeze({
  runSource(editor, record) {
    const projection = editor.projectionFor(record);
    const grammar = projection ? editor.grammarFor(record) : null;
    if (!projection || !grammar?.graph) return null;

    const mode = record.data?.source?.mode ?? null;
    if (mode === 'toggle') record.data.source.current = record.data.source.current !== true;

    editor.flowRuntimeState = FloatingGraphRuntime.createState();
    const trace = { nodes: new Set(), links: new Set(), state_writes: [] };
    const queue = [{
      node_ref: record.id,
      via_link_ref: null,
      token: null,
    }];
    let steps = 0;
    let lastStatus = 'idle';

    while (queue.length && steps < 128) {
      const current = queue.shift();
      const result = FloatingGraphRuntime.arrive(
        editor.document,
        projection,
        grammar,
        editor.flowRuntimeState,
        current.node_ref,
        {
          via_link_ref: current.via_link_ref,
          token: current.token,
        },
      );
      trace.nodes.add(current.node_ref);
      if (current.via_link_ref) trace.links.add(current.via_link_ref);
      for (const write of result.state_writes ?? []) {
        trace.state_writes.push(structuredClone(write));
        trace.links.add(write.link_ref);
      }
      lastStatus = result.status;
      steps += 1;

      if (result.status !== 'advanced') continue;
      for (const next of result.next ?? []) {
        queue.push({
          node_ref: next.node_ref,
          via_link_ref: next.link_ref,
          token: next.token ?? result.token ?? current.token,
        });
      }
    }

    if (steps >= 128) lastStatus = 'stopped_cycle_guard';
    editor.flowTrace = trace;
    editor.render();

    if (record.data?.source?.mode === 'button') {
      editor.setStatus(
        trace.state_writes.length
          ? `button emitted → ${trace.state_writes.length} VALUE write(s)`
          : 'button emitted · no StateBind target',
      );
    } else {
      editor.setStatus(
        `flow ${lastStatus} · ${trace.nodes.size} node(s) · ${trace.state_writes.length} VALUE write(s)`,
      );
    }
    return { status: lastStatus, trace };
  },
});
