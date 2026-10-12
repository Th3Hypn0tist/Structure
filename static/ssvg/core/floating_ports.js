// Shared projection-only dynamic port geometry for FloatingGraph nodes.
//
// Semantic Link identity and direction remain canonical elsewhere. This module
// only determines where already-explicit incoming/outgoing topology Links attach
// visually. No port angle, fan order or orientation mode is semantic authority.

function normalizeAngle(value) {
  let angle = Number(value) || 0;
  angle %= 360;
  if (angle < 0) angle += 360;
  return angle;
}

function settings(projection, nodeRef) {
  const raw = projection?.dynamic_port_settings?.[nodeRef] ?? {};
  return {
    orientation_mode: raw.orientation_mode === 'fixed' ? 'fixed' : 'automatic',
    angle_deg: normalizeAngle(raw.angle_deg ?? 0),
  };
}

function setSettings(projection, nodeRef, values = {}) {
  if (!projection.dynamic_port_settings || typeof projection.dynamic_port_settings !== 'object') {
    projection.dynamic_port_settings = {};
  }
  const current = settings(projection, nodeRef);
  const mode = values.orientation_mode ?? current.orientation_mode;
  if (!['automatic', 'fixed'].includes(mode)) {
    throw new Error(`invalid dynamic port orientation mode: ${mode}`);
  }
  projection.dynamic_port_settings[nodeRef] = {
    orientation_mode: mode,
    angle_deg: normalizeAngle(values.angle_deg ?? current.angle_deg),
  };
  return projection.dynamic_port_settings[nodeRef];
}

function pointOnRect(rect, angleDeg) {
  const radians = normalizeAngle(angleDeg) * Math.PI / 180;
  const dx = Math.cos(radians);
  const dy = Math.sin(radians);
  const halfW = Math.max(1, Number(rect.w ?? 1) / 2);
  const halfH = Math.max(1, Number(rect.h ?? 1) / 2);
  const tx = Math.abs(dx) < 1e-9 ? Infinity : halfW / Math.abs(dx);
  const ty = Math.abs(dy) < 1e-9 ? Infinity : halfH / Math.abs(dy);
  const scale = Math.min(tx, ty);
  return [
    Number(rect.x ?? 0) + dx * scale,
    Number(rect.y ?? 0) + dy * scale,
  ];
}

function normalizedVector(dx, dy) {
  const length = Math.hypot(dx, dy);
  return length > 1e-9 ? [dx / length, dy / length] : [0, 0];
}

function automaticOutputAngle(recordRect, incoming, outgoing, geometry) {
  let vx = 0;
  let vy = 0;

  for (const link of outgoing) {
    const target = geometry.get(link.target_ref);
    if (!target) continue;
    const [x, y] = normalizedVector(target.x - recordRect.x, target.y - recordRect.y);
    vx += x;
    vy += y;
  }
  for (const link of incoming) {
    const source = geometry.get(link.source_ref);
    if (!source) continue;
    // Output direction points away from the incoming neighborhood.
    const [x, y] = normalizedVector(recordRect.x - source.x, recordRect.y - source.y);
    vx += x;
    vy += y;
  }

  if (Math.hypot(vx, vy) < 1e-9) return 0;
  return normalizeAngle(Math.atan2(vy, vx) * 180 / Math.PI);
}

function fanAngles(count, centerAngle) {
  if (count <= 0) return [];
  if (count === 1) return [normalizeAngle(centerAngle)];
  const span = Math.min(120, 22 * (count - 1));
  const step = span / (count - 1);
  return Array.from({ length: count }, (_, index) =>
    normalizeAngle(centerAngle - span / 2 + step * index)
  );
}

function topologyLinks(document, projection, grammar, record) {
  const linkType = grammar?.graph?.topology_link_type ?? null;
  const links = document.links.filter(link =>
    link.projection_ref === projection.id && link.link_type === linkType
  );
  return {
    incoming: links
      .filter(link => link.target_ref === record.id)
      .sort((a, b) => String(a.id).localeCompare(String(b.id))),
    outgoing: links
      .filter(link => link.source_ref === record.id)
      .sort((a, b) => String(a.id).localeCompare(String(b.id))),
  };
}

function model(document, projection, grammar, record, geometry) {
  const descriptor = grammar?.item_types?.[record?.item_type]?.port_model ?? null;
  if (descriptor?.kind !== 'opposed_dynamic_sets') return null;
  const rect = geometry.get(record.id);
  if (!rect) return null;

  const { incoming, outgoing } = topologyLinks(document, projection, grammar, record);
  const current = settings(projection, record.id);
  const outputCenter = current.orientation_mode === 'fixed'
    ? current.angle_deg
    : automaticOutputAngle(rect, incoming, outgoing, geometry);
  const inputCenter = normalizeAngle(outputCenter + Number(descriptor.center_angle_delta ?? 180));

  const inputAngles = fanAngles(incoming.length, inputCenter);
  const outputAngles = fanAngles(outgoing.length, outputCenter);
  const inputByLink = new Map();
  const outputByLink = new Map();

  incoming.forEach((link, index) => {
    inputByLink.set(link.id, {
      link_ref: link.id,
      direction: 'input',
      angle_deg: inputAngles[index],
      point: pointOnRect(rect, inputAngles[index]),
    });
  });
  outgoing.forEach((link, index) => {
    outputByLink.set(link.id, {
      link_ref: link.id,
      direction: 'output',
      angle_deg: outputAngles[index],
      point: pointOnRect(rect, outputAngles[index]),
    });
  });

  return {
    orientation_mode: current.orientation_mode,
    output_center_deg: outputCenter,
    input_center_deg: inputCenter,
    input_ports: [...inputByLink.values()],
    output_ports: [...outputByLink.values()],
    input_by_link: inputByLink,
    output_by_link: outputByLink,
  };
}

function linkEndpointPair(document, projection, grammar, link, sourceRect, targetRect, geometry, fallback) {
  const sourceRecord = document.items.find(item => item.id === link.source_ref) ?? null;
  const targetRecord = document.items.find(item => item.id === link.target_ref) ?? null;
  const sourceModel = sourceRecord ? model(document, projection, grammar, sourceRecord, geometry) : null;
  const targetModel = targetRecord ? model(document, projection, grammar, targetRecord, geometry) : null;
  const sourcePort = sourceModel?.output_by_link.get(link.id) ?? null;
  const targetPort = targetModel?.input_by_link.get(link.id) ?? null;

  if (!sourcePort && !targetPort) return fallback;
  return {
    sourceSide: fallback.sourceSide,
    targetSide: fallback.targetSide,
    source: sourcePort?.point ?? fallback.source,
    target: targetPort?.point ?? fallback.target,
    source_angle_deg: sourcePort?.angle_deg ?? null,
    target_angle_deg: targetPort?.angle_deg ?? null,
  };
}

export const FloatingPorts = Object.freeze({
  normalizeAngle,
  settings,
  setSettings,
  pointOnRect,
  fanAngles,
  automaticOutputAngle,
  topologyLinks,
  model,
  linkEndpointPair,
});
