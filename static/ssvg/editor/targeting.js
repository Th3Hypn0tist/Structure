// Shared editor target acquisition service.
//
// Candidate qualification remains semantic policy supplied by the editor or a
// projection capability. This service owns repeated candidate collection,
// anchor coordinate projection and density-adaptive acquisition.

import { DensityAdaptiveTargeting } from '../../webgui/density_adaptive_targeting.js';
import { SemanticCommands } from '../core/semantic_commands.js';

export class EditorTargeting {
  constructor(editor, anchors) {
    this.editor = editor;
    this.anchors = anchors;
  }

  acquire(clientX, clientY, candidates, targeting = {}) {
    return DensityAdaptiveTargeting.acquire(
      { x: clientX, y: clientY },
      candidates,
      {
        minRadius: Number(targeting?.minRadius ?? 6),
        maxRadius: Number(targeting?.maxRadius ?? 30),
        competitionScale: Number(targeting?.competitionScale ?? 0.5),
      },
    );
  }

  anchorCandidates({ sourceRef = null, sourceRule = null } = {}) {
    const editor = this.editor;
    const source = sourceRef ? editor.index().get(sourceRef)?.record : null;
    const result = [];

    for (const record of [...editor.document.items, ...editor.document.boxes]) {
      const visual = editor.visualRecord(record);
      if (!visual || !editor.geometry.has(record.id)) continue;

      if (source && record.role === 'field' && record.data?.semantic_targets) {
        result.push(...editor.schemaSemanticTargetCandidates(source, sourceRule, record, visual));
        continue;
      }

      for (const side of this.anchors.sides(record)) {
        const targetRule = this.anchors.rule(record, side);
        if (!targetRule) continue;
        const mode = source
          ? editor.bindingMode(source, record, sourceRule, targetRule, null)
          : null;
        if (
          source
          && (!mode || !editor.isValidCandidate(source, record, sourceRule, targetRule, null))
        ) continue;

        if (
          !sourceRule
          && !(
            targetRule.link === true
            || targetRule.bind === true
            || (Array.isArray(targetRule.add) && targetRule.add.length)
          )
        ) continue;

        const [x, y] = this.anchors.point(visual, side);
        const client = editor.worldToClient(x, y);
        result.push({
          id: `${record.id}:${side}`,
          record_ref: record.id,
          side,
          mode,
          target_kind: null,
          world_x: x,
          world_y: y,
          x: client.x,
          y: client.y,
        });
      }
    }

    return result;
  }

  acquireAnchor(clientX, clientY, options = {}) {
    return this.acquire(
      clientX,
      clientY,
      this.anchorCandidates(options),
      options.targeting,
    );
  }

  linkEndpointCandidates(drag) {
    const editor = this.editor;
    const link = editor.document.links.find(candidate => candidate.id === drag.link_ref);
    const context = editor.graphLinkGrammar(link);
    if (!link || !context) return [];

    const result = [];
    for (
      const record of editor.document.items
        .filter(item => item.projection_ref === link.projection_ref)
    ) {
      const visual = editor.visualRecord(record);
      if (!visual || !editor.geometry.has(record.id)) continue;

      for (const side of this.anchors.sides(record)) {
        const patch = drag.endpoint === 'source'
          ? {
              source_ref: record.id,
              source_anchor: side,
              output_anchor: side,
            }
          : {
              target_ref: record.id,
              target_anchor: side,
              output_anchor: link.source_anchor ?? 'right',
            };

        if (!SemanticCommands.canRewireGraphLink(
          editor.document,
          context.grammar,
          link.id,
          patch,
        )) continue;

        const [x, y] = this.anchors.point(visual, side);
        const client = editor.worldToClient(x, y);
        result.push({
          id: `${record.id}:${side}`,
          record_ref: record.id,
          side,
          world_x: x,
          world_y: y,
          x: client.x,
          y: client.y,
        });
      }
    }
    return result;
  }

  acquireLinkEndpoint(clientX, clientY, drag) {
    return this.acquire(
      clientX,
      clientY,
      this.linkEndpointCandidates(drag),
      {
        minRadius: 6,
        maxRadius: 30,
        competitionScale: 0.5,
      },
    );
  }
}
