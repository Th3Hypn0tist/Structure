import { state, registerService } from './structure_runtime.js';

function normalize(readiness) {
  if (!readiness || typeof readiness !== 'object') throw new Error('readiness must be an object');
  const affected = readiness.affected_refs;
  const roots = readiness.unresolved_root_refs;
  const findings = readiness.findings;
  if (!Array.isArray(affected) || !affected.every(ref => typeof ref === 'string')) throw new Error('readiness.affected_refs must be an array of strings');
  if (!Array.isArray(roots) || !roots.every(ref => typeof ref === 'string')) throw new Error('readiness.unresolved_root_refs must be an array of strings');
  if (!Array.isArray(findings)) throw new Error('readiness.findings must be an array');
  return {
    status: readiness.status === 'unresolved' ? 'unresolved' : 'resolved',
    findings,
    unresolvedRootRefs: new Set(roots),
    affectedRefs: new Set(affected),
  };
}

function set(readiness) {
  state.readiness = normalize(readiness);
  return state.readiness;
}

function clear() {
  state.readiness = null;
}

function isAffected(ref) {
  return Boolean(state.readiness?.affectedRefs.has(ref));
}

function isRoot(ref) {
  return Boolean(state.readiness?.unresolvedRootRefs.has(ref));
}

export const StructureReadiness = Object.freeze({ set, clear, isAffected, isRoot });
registerService('readiness', StructureReadiness);
