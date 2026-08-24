// Derived lookup indexes for causal playback.
// Semantic graph construction and scheduling belong to causal_read_semantics.js.
(() => {
  if (typeof traceEndTimes !== 'function' || typeof activeTraceForRef !== 'function' || typeof traceRouteEdges !== 'function') {
    throw new Error('causal_perf requires causal projection semantics');
  }

  function ensureIncoming(trace) {
    if (trace.__incomingSchedules) return trace.__incomingSchedules;
    const incoming = new Map();
    for (const edge of trace.graph.edges) {
      const schedule = trace.schedules.get(edge.id);
      if (!schedule) continue;
      if (!incoming.has(edge.to)) incoming.set(edge.to, []);
      incoming.get(edge.to).push(schedule);
    }
    trace.__incomingSchedules = incoming;
    return incoming;
  }

  traceEndTimes = function traceEndTimesIndexed(trace) {
    if (trace.__contentEnd === undefined) {
      let contentEnd = playbackApi().timingMs().activation;
      for (const schedule of trace.schedules.values()) contentEnd = Math.max(contentEnd, schedule.nextAt);
      trace.__contentEnd = contentEnd;
    }
    const timing = playbackApi().timingMs();
    return {
      contentEnd: trace.__contentEnd,
      holdEnd: trace.__contentEnd + timing.hold,
      fadeEnd: trace.__contentEnd + timing.hold + timing.fade,
    };
  };

  activeTraceForRef = function activeTraceForRefIndexed(ref, globalElapsed) {
    const timing = playbackApi().timingMs();
    for (let index = causalProjection.currentEvents.length - 1; index >= 0; index--) {
      const trace = causalProjection.currentEvents[index];
      const local = globalElapsed - trace.startedAt;
      const alpha = traceAlpha(trace, globalElapsed);
      if (alpha <= 0) continue;
      if (ref === trace.rootEventRef && local >= 0 && local < timing.activation) {
        return { trace, alpha, local, reached: 0 };
      }
      for (const schedule of ensureIncoming(trace).get(ref) ?? []) {
        const state = causalPlaybackState(schedule, local);
        if (state.targetActive) return { trace, alpha, local, reached: schedule.arrival };
      }
    }
    return null;
  };

  traceRouteEdges = function traceRouteEdgesIndexed(trace) {
    if (trace.__routeEdges) return trace.__routeEdges;
    const grouped = new Map();
    for (const edge of trace.graph.edges) {
      if (edge.linkType === 'event_cause') continue;
      const sourceOwner = ownerForRef(edge.from, trace.graph.index);
      const targetOwner = ownerForRef(edge.to, trace.graph.index);
      if (!sourceOwner || !targetOwner || sourceOwner.id === targetOwner.id) continue;
      const key = eventRouteKey(sourceOwner, targetOwner);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(edge);
    }
    for (const edges of grouped.values()) {
      edges.sort((a, b) => (trace.schedules.get(a.id)?.order ?? Infinity) - (trace.schedules.get(b.id)?.order ?? Infinity));
    }
    trace.__routeEdges = grouped;
    return grouped;
  };

  window.StructureCausalPerf = Object.freeze({
    stats: trace => ({
      edges: trace?.graph?.edges?.length ?? 0,
      incomingRefs: trace?.__incomingSchedules?.size ?? 0,
      routes: trace?.__routeEdges?.size ?? 0,
    }),
  });
})();
