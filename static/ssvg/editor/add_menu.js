// One cascading Add menu for all semantic node creation entry points.
//
// The source context determines candidates through NodeCreation. The UI is
// shared by Add controls and anchor-drag; projection/node semantics remain in
// node-group metadata and the generic resolver.

import { NodeCreation } from '../core/node_creation.js';

function groupChoice(group) {
  return {
    id: group.id,
    label: String(group.label ?? group.id).replace(/\s+nodes$/i, ''),
    group,
  };
}

export class EditorAddMenu {
  constructor(editor) {
    this.editor = editor;
  }

  openForSource(source, {
    clientX,
    clientY,
    world,
    sourceSide = 'right',
  } = {}) {
    const grammar = this.editor.grammarFor(source);
    if (!grammar?.node_groups) return false;

    const groups = NodeCreation.groupedCandidates(grammar, source);
    if (!groups.length) {
      this.editor.setStatus('no semantically valid node can be added here');
      return false;
    }

    this.editor.forms.choices(
      clientX,
      clientY,
      'Add',
      groups.map(groupChoice),
      choice => {
        this.openTypes(source, choice.group, {
          clientX,
          clientY,
          world,
          sourceSide,
        });
        return false;
      },
    );
    return true;
  }

  openTypes(source, group, context) {
    const candidates = group.candidates ?? [];
    if (!candidates.length) return false;

    this.editor.forms.choices(
      context.clientX,
      context.clientY,
      group.label,
      candidates.map(candidate => ({
        id: candidate.type,
        label: candidate.label ?? candidate.type,
        candidate,
      })),
      choice => {
        const candidate = choice.candidate;
        if (candidate.bind_points?.length) {
          this.openBindPoints(source, candidate, context);
          return false;
        }
        this.editor.createNodeCandidateFromAnchor(source, candidate, null, context);
        return true;
      },
    );
    return true;
  }

  openBindPoints(source, candidate, context) {
    this.editor.forms.choices(
      context.clientX,
      context.clientY,
      'Bind point',
      candidate.bind_points.map(point => ({
        id: point.id,
        label: point.label ?? point.id,
        point,
      })),
      choice => {
        this.editor.createNodeCandidateFromAnchor(source, candidate, choice.point, context);
        return true;
      },
    );
    return true;
  }
}
