// Canonical Event read semantics.
//
// event_read is an Event prerequisite, not a trigger. Its canonical direction
// remains source -> Event. When an Event is activated, all of its event_read
// prerequisites travel in parallel; Event effects may start only after every
// read has arrived. No domain-specific behavior lives here.
(() => {
  const EVENT_FORWARD_TYPES = new Set(['event_effect', 'event_output', 'event_cause']);
  const EFFECT_FORWARD_TYPES = new Set(['effect_target']);
  const ENTITY_FORWARD_TYPES = new Set(['event_condition', 'event_input', 'event_cause']);

  function forwardTypesFor(item) {
    const type = item.kind === 'entity' ? 'entity' : item.propertyType;
    if (type === 'event') return EVENT_FORWARD_TYPES;
    if (type === 'effect') return EFFECT_FORWARD_TYPES;
    return ENTITY_FORWARD_TYPES;
  }

  function canonicalCausalIndexes() {
    const links = canonicalLinks();
    const outgoing = new Map();
    const readsByEvent = new Map();
    for (const link of links) {
      const value = link.value;
      if (!outgoing.has(value.parent_ref)) outgoing.set(value.parent_ref, []);
      outgoing.get(value.parent_ref).push(link);
      if (value.link_type_ref === 'event_read') {
        if (!readsByEvent.has(value.child_ref)) readsByEvent.set(value.child_ref, []);
        readsByEvent.get(value.child_ref).push(link);
      }
    }
    return { outgoing, readsByEvent };
  }

  buildCausalGraph = function buildCausalGraphWithReads(rootRef, maxDepth = 8) {
    const index = canonicalIndex();
    const root = index.get(rootRef);
    if (!root || root.propertyType !== 'event') throw new Error(`causal root must be Event: ${rootRef}`);

    const { outgoing, readsByEvent } = canonicalCausalIndexes();
    const nodes = new Map([[rootRef, { ref: rootRef, depth: 0 }]]);
    const edges = [];
    const seenEdges = new Set();
    const queue = [{ ref: rootRef, depth: 0, path: new Set([rootRef]) }];
    let head = 0;

    const addEdge = (property, value, from, to, depth, cycle, prerequisite = false) => {
      const key = `${property.id}:${from}:${to}`;
      if (seenEdges.has(key)) return false;
      seenEdges.add(key);
      edges.push({
        id: property.id,
        from,
        to,
        linkType: value.link_type_ref,
        depth,
        cycle,
        prerequisite,
        order: edges.length,
      });
      return true;
    };

    while (head < queue.length) {
      const current = queue[head++];
      if (current.depth >= maxDepth) continue;
      const item = index.get(current.ref);
      if (!item) throw new Error(`causal ref unresolved: ${current.ref}`);

      // Reads belong to the Event they feed. They are represented in canonical
      // source -> Event direction but do not enqueue their sources for causal
      // traversal; they are prerequisites for this Event activation only.
      if (item.kind === 'property' && item.propertyType === 'event') {
        for (const { property, value } of readsByEvent.get(current.ref) ?? []) {
          if (!index.has(value.parent_ref)) throw new Error(`event_read source unresolved: ${value.parent_ref}`);
          addEdge(property, value, value.parent_ref, current.ref, current.depth, false, true);
          if (!nodes.has(value.parent_ref)) nodes.set(value.parent_ref, { ref: value.parent_ref, depth: current.depth, prerequisite: true });
        }
      }

      const allowed = forwardTypesFor(item);
      for (const { property, value } of outgoing.get(current.ref) ?? []) {
        if (!allowed.has(value.link_type_ref)) continue;
        const targetRef = value.child_ref;
        if (!index.has(targetRef)) throw new Error(`causal target unresolved: ${targetRef}`);
        const cycle = current.path.has(targetRef);
        const nextDepth = current.depth + 1;
        if (!addEdge(property, value, current.ref, targetRef, nextDepth, cycle, false)) continue;
        const existing = nodes.get(targetRef);
        if (!existing || nextDepth < existing.depth) nodes.set(targetRef, { ref: targetRef, depth: nextDepth });
        if (!cycle) {
          const path = new Set(current.path);
          path.add(targetRef);
          queue.push({ ref: targetRef, depth: nextDepth, path });
        }
      }
    }

    return { rootRef, index, nodes: [...nodes.values()], edges };
  };

  function isEventTarget(graph, ref) {
    const item = graph.index.get(ref);
    return Boolean(item && item.kind === 'property' && item.propertyType === 'event');
  }

  causalEdgeSchedules = function causalEdgeSchedulesWithReadBarriers(graph) {
    const timing = playbackApi().timingMs();
    const outgoing = new Map();
    const readsByEvent = new Map();
    const edgeOrder = new Map();

    graph.edges.forEach((edge, index) => {
      edgeOrder.set(edge.id, index);
      if (edge.prerequisite && edge.linkType === 'event_read') {
        if (!readsByEvent.has(edge.to)) readsByEvent.set(edge.to, []);
        readsByEvent.get(edge.to).push(edge);
        return;
      }
      if (!outgoing.has(edge.from)) outgoing.set(edge.from, []);
      outgoing.get(edge.from).push(edge);
    });
    for (const edges of outgoing.values()) edges.sort((a, b) => edgeOrder.get(a.id) - edgeOrder.get(b.id));
    for (const edges of readsByEvent.values()) edges.sort((a, b) => edgeOrder.get(a.id) - edgeOrder.get(b.id));

    const schedules = new Map();
    const bestReady = new Map([[graph.rootRef, timing.activation]]);
    const bestIncomingOrder = new Map([[graph.rootRef, -1]]);
    const queue = [{ ref: graph.rootRef, readyAt: timing.activation, incomingOrder: -1 }];

    while (queue.length) {
      queue.sort((a, b) => a.readyAt - b.readyAt || a.incomingOrder - b.incomingOrder || a.ref.localeCompare(b.ref));
      const current = queue.shift();
      if (Math.abs((bestReady.get(current.ref) ?? Infinity) - current.readyAt) > 1e-6) continue;
      if ((bestIncomingOrder.get(current.ref) ?? Infinity) !== current.incomingOrder) continue;

      const currentItem = graph.index.get(current.ref);
      const currentIsEvent = Boolean(currentItem && currentItem.kind === 'property' && currentItem.propertyType === 'event');
      let forwardReadyAt = current.readyAt;

      if (currentIsEvent) {
        // All reads begin together. The slowest read defines the Event barrier.
        for (const edge of readsByEvent.get(current.ref) ?? []) {
          const start = current.readyAt;
          const arrival = start + timing.travel;
          const order = edgeOrder.get(edge.id);
          schedules.set(edge.id, {
            start,
            arrival,
            effectEnd: arrival,
            nextAt: arrival,
            sourceReadyAt: current.readyAt,
            branchIndex: 0,
            order,
            targetIsEvent: true,
            staticCause: false,
            prerequisite: true,
          });
          forwardReadyAt = Math.max(forwardReadyAt, arrival);
        }
      }

      const siblings = outgoing.get(current.ref) ?? [];
      for (let branchIndex = 0; branchIndex < siblings.length; branchIndex++) {
        const edge = siblings[branchIndex];
        const start = forwardReadyAt + branchIndex * timing.branch;
        const targetIsEvent = isEventTarget(graph, edge.to);
        const staticCause = edge.linkType === 'event_cause';
        const arrival = staticCause ? start : start + timing.travel;
        const effectEnd = arrival + (targetIsEvent ? timing.activation : timing.target);
        const nextAt = effectEnd + (targetIsEvent ? timing.next : 0);
        const order = edgeOrder.get(edge.id);
        schedules.set(edge.id, {
          start,
          arrival,
          effectEnd,
          nextAt,
          sourceReadyAt: forwardReadyAt,
          branchIndex,
          order,
          targetIsEvent,
          staticCause,
          prerequisite: false,
        });

        if (edge.cycle) continue;
        const previousReady = bestReady.get(edge.to);
        const previousOrder = bestIncomingOrder.get(edge.to) ?? Infinity;
        const earlier = previousReady === undefined || nextAt < previousReady - 1e-6;
        const stableTie = previousReady !== undefined && Math.abs(nextAt - previousReady) <= 1e-6 && order < previousOrder;
        if (!earlier && !stableTie) continue;
        bestReady.set(edge.to, nextAt);
        bestIncomingOrder.set(edge.to, order);
        queue.push({ ref: edge.to, readyAt: nextAt, incomingOrder: order });
      }
    }

    return schedules;
  };

  // A pure event_cause route is a visible causal relation but not a moving
  // transport. Keep its baseline marker fixed; routes carrying reads/effects
  // retain normal directional motion.
  const baseEventRouteFlowProgress = eventRouteFlowProgress;
  eventRouteFlowProgress = function eventRouteFlowProgressWithStaticCauses(routeKey, now) {
    const index = canonicalIndex();
    const routeLinks = canonicalLinks().filter(({ value }) => {
      if (!CAUSAL_LINK_TYPES.has(value.link_type_ref)) return false;
      const sourceOwner = ownerForRef(value.parent_ref, index);
      const targetOwner = ownerForRef(value.child_ref, index);
      return sourceOwner && targetOwner && sourceOwner.id !== targetOwner.id && eventRouteKey(sourceOwner, targetOwner) === routeKey;
    });
    if (routeLinks.length && routeLinks.every(({ value }) => value.link_type_ref === 'event_cause')) return 0;
    return baseEventRouteFlowProgress(routeKey, now);
  };

  window.StructureCausalReadSemantics = Object.freeze({
    buildGraph: buildCausalGraph,
    schedule: causalEdgeSchedules,
  });
})();
