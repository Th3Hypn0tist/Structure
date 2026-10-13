// One cascading Add menu for all semantic node creation entry points.
//
// Empty canvas, Add controls and anchor-drag all use the same declarative
// nested choice tree. NodeCreation owns semantic candidate filtering; this
// service only maps candidates to generic context-menu choices.

import { NodeCreation } from '../core/node_creation.js';
import { ProjectionRegistry } from '../projections/index.js';

function cleanGroupLabel(group) {
  return String(group?.menu_label ?? group?.label ?? group?.id ?? 'Nodes')
    .replace(/\s+nodes$/i, '');
}

function bindPointChoice(candidate, point) {
  return {
    id: `bind:${candidate.type}:${point.id}`,
    label: point.label ?? point.id,
    kind: 'bind_point',
    candidate,
    point,
  };
}

function candidateChoice(candidate) {
  const points = candidate.bind_points ?? [];
  return {
    id: `node:${candidate.type}`,
    label: candidate.label ?? candidate.type,
    kind: 'node_candidate',
    candidate,
    ...(points.length ? {
      childTitle: 'Bind point',
      children: points.map(point => bindPointChoice(candidate, point)),
    } : {}),
  };
}

function collapseUnaryChoice(choice) {
  const children = (choice.children ?? []).map(collapseUnaryChoice);
  if (children.length !== 1) {
    return {
      ...choice,
      ...(children.length ? { children } : { children: undefined }),
    };
  }

  const only = children[0];

  // One child is not a real decision. If it is already a leaf, keep the
  // parent's display label but inherit the child's action payload.
  if (!(only.children?.length)) {
    return {
      ...choice,
      ...only,
      id: choice.id,
      label: choice.label,
      children: undefined,
      childTitle: undefined,
    };
  }

  // The only child still contains a real decision. Skip the redundant level
  // and expose that decision directly.
  return {
    ...choice,
    children: only.children,
    childTitle: only.childTitle ?? choice.childTitle ?? only.label,
  };
}

function resolveDecision(title, choices) {
  let nextTitle = title;
  let nextChoices = (choices ?? []).map(collapseUnaryChoice);

  while (nextChoices.length === 1) {
    const only = nextChoices[0];
    if (!(only.children?.length)) {
      return { leaf: only, title: nextTitle, choices: [] };
    }
    nextTitle = only.childTitle ?? only.label ?? nextTitle;
    nextChoices = only.children.map(collapseUnaryChoice);
  }

  return { leaf: null, title: nextTitle, choices: nextChoices };
}

export class EditorAddMenu {
  constructor(editor) {
    this.editor = editor;
  }

  rootEntries() {
    const nodeEntries = [];
    const projectionEntries = [];

    for (const projection of ProjectionRegistry.list()) {
      if (projection.authoring?.add_menu === false) continue;

      if (Array.isArray(projection.node_groups) && projection.node_groups.length) {
        for (const group of projection.node_groups) {
          const types = (group.types ?? []).filter(type =>
            projection.item_types?.[type]?.creatable !== false
          );
          if (!types.length) continue;

          nodeEntries.push({
            id: `node-group:${projection.id}:${group.id}`,
            label: cleanGroupLabel(group),
            kind: 'node_group',
            projection_type: projection.id,
            group_id: group.id,
            childTitle: cleanGroupLabel(group),
            children: types.map(type => ({
              id: `seed:${projection.id}:${type}`,
              label: projection.item_types?.[type]?.defaults?.label ?? type,
              kind: 'seed_node',
              projection_type: projection.id,
              type,
            })),
          });
        }
        continue;
      }

      projectionEntries.push({
        id: `projection:${projection.id}`,
        label: projection.label,
        kind: 'projection',
        projection_type: projection.id,
      });
    }

    // Node families are the primary creation vocabulary; whole-projection
    // authoring choices follow them.
    return [...nodeEntries, ...projectionEntries];
  }

  openDecision(clientX, clientY, title, choices, commit) {
    const decision = resolveDecision(title, choices);

    if (decision.leaf) {
      return commit(decision.leaf);
    }

    if (!decision.choices.length) return false;

    return this.editor.forms.choices(
      clientX,
      clientY,
      decision.title,
      decision.choices,
      choice => commit(choice),
    );
  }

  commitCanvasChoice(choice, origin) {
    if (choice.kind === 'projection') {
      this.editor.addProjection(choice.projection_type, origin);
      return true;
    }
    if (choice.kind === 'seed_node') {
      this.editor.addProjection(choice.projection_type, origin, { seedType: choice.type });
      return true;
    }
    return false;
  }

  openCanvas(clientX, clientY, origin) {
    return this.openDecision(
      clientX,
      clientY,
      'Add new',
      this.rootEntries(),
      choice => this.commitCanvasChoice(choice, origin),
    );
  }

  sourceEntries(source) {
    const grammar = this.editor.grammarFor(source);
    if (!grammar?.node_groups) return [];

    return NodeCreation.groupedCandidates(
      this.editor.document,
      grammar,
      source,
    ).map(group => ({
      id: `group:${group.id}`,
      label: cleanGroupLabel(group),
      kind: 'candidate_group',
      childTitle: cleanGroupLabel(group),
      children: group.candidates.map(candidateChoice),
    }));
  }

  commitSourceChoice(source, choice, context) {
    if (choice.kind === 'bind_point') {
      this.editor.createNodeCandidateFromAnchor(
        source,
        choice.candidate,
        choice.point,
        context,
      );
      return true;
    }

    if (choice.kind === 'node_candidate') {
      this.editor.createNodeCandidateFromAnchor(
        source,
        choice.candidate,
        null,
        context,
      );
      return true;
    }

    return false;
  }

  openForSource(source, {
    clientX,
    clientY,
    world,
    sourceSide = 'right',
  } = {}) {
    const choices = this.sourceEntries(source);
    if (!choices.length) {
      this.editor.setStatus('no semantically valid node can be added here');
      return false;
    }

    const context = { clientX, clientY, world, sourceSide };

    return this.openDecision(
      clientX,
      clientY,
      'Add',
      choices,
      choice => this.commitSourceChoice(source, choice, context),
    );
  }
}
