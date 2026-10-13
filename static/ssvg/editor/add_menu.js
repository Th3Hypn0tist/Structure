// One cascading Add menu for all semantic node creation entry points.
//
// The source context determines candidates through NodeCreation. The UI is
// shared by Add controls and anchor-drag; projection/node semantics remain in
// node-group metadata and the generic resolver.

import { NodeCreation } from '../core/node_creation.js';
import { ProjectionRegistry } from '../projections/index.js';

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

  rootEntries() {
    const entries = [];
    for (const projection of ProjectionRegistry.list()) {
      if (projection.authoring?.add_menu === false) continue;

      if (Array.isArray(projection.node_groups) && projection.node_groups.length) {
        for (const group of projection.node_groups) {
          const types = (group.types ?? []).filter(type =>
            projection.item_types?.[type]?.creatable !== false
          );
          if (!types.length) continue;
          entries.push({
            id: `node-group:${projection.id}:${group.id}`,
            label: String(group.menu_label ?? group.label ?? group.id).replace(/\s+nodes$/i, ''),
            kind: 'node_group',
            projection_type: projection.id,
            group_id: group.id,
            types,
          });
        }
        continue;
      }

      entries.push({
        id: `projection:${projection.id}`,
        label: projection.label,
        kind: 'projection',
        projection_type: projection.id,
      });
    }
    return entries;
  }

  openCanvas(clientX, clientY, origin) {
    this.editor.forms.choices(
      clientX,
      clientY,
      'Add new',
      this.rootEntries(),
      choice => {
        if (choice.kind === 'projection') {
          this.editor.addProjection(choice.projection_type, origin);
          return true;
        }

        const projection = ProjectionRegistry.get(choice.projection_type);
        const group = projection.node_groups?.find(item => item.id === choice.group_id);
        const types = (group?.types ?? []).filter(type =>
          projection.item_types?.[type]?.creatable !== false
        );
        if (!types.length) return true;

        if (types.length === 1) {
          this.editor.addProjection(choice.projection_type, origin, { seedType: types[0] });
          return true;
        }

        this.editor.forms.choices(
          clientX,
          clientY,
          String(group.menu_label ?? group.label ?? group.id).replace(/\s+nodes$/i, ''),
          types.map(type => ({
            id: type,
            label: projection.item_types?.[type]?.defaults?.label ?? type,
            type,
          })),
          nodeChoice => {
            this.editor.addProjection(choice.projection_type, origin, { seedType: nodeChoice.type });
            return true;
          },
        );
        return false;
      },
    );
    return true;
  }

  openForSource(source, {
    clientX,
    clientY,
    world,
    sourceSide = 'right',
  } = {}) {
    const grammar = this.editor.grammarFor(source);
    if (!grammar?.node_groups) return false;

    const groups = NodeCreation.groupedCandidates(this.editor.document, grammar, source);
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
