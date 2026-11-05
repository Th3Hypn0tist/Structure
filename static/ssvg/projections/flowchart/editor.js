// Flowchart-specific editor capability.

import { CanonicalLinkAdapter } from '../../core/canonical_link_adapter.js';
import { SemanticCommands } from '../../core/semantic_commands.js';
import { FlowReadiness } from '../../core/flow_readiness.js';
import { FloatingPorts } from '../../core/floating_ports.js';
import { svg } from '../../../websvg/svg.js';

export const FlowchartEditor = Object.freeze({
  nodePortSettings(editor, record) {
    if (record?.item_type !== 'decision') return null;
    const projection = editor.projectionFor(record);
    return projection ? FloatingPorts.settings(projection, record.id) : null;
  },

  setNodePortSettings(editor, record, values) {
    if (record?.item_type !== 'decision') return;
    const projection = editor.projectionFor(record);
    if (!projection) return;
    FloatingPorts.setSettings(projection, record.id, {
      orientation_mode: values.port_orientation_mode,
      angle_deg: values.port_angle_deg,
    });
  },

  activateRecord(editor, record) {
    const behavior = editor.definitionFor(record)?.behavior ?? record.data?.behavior;
    if (behavior !== 'state_source') return false;
    editor.runFlowSource(record);
    return true;
  },

  itemPresentation(editor, record, rect) {
    const projection = editor.projectionFor(record);
    const grammar = projection ? editor.grammarFor(record) : null;
    if (!projection || !grammar?.graph) return null;

    return {
      readiness: FlowReadiness.evaluateNode(editor.document, grammar, record),
      portModel: FloatingPorts.model(
        editor.document,
        projection,
        grammar,
        record,
        editor.geometry,
      ),
      decorate({ group, label }) {
        const readiness = FlowReadiness.evaluateNode(editor.document, grammar, record);
        const portModel = FloatingPorts.model(
          editor.document,
          projection,
          grammar,
          record,
          editor.geometry,
        );

        if (portModel) {
          for (const port of [...portModel.input_ports, ...portModel.output_ports]) {
            group.append(svg('circle', {
              class: `ssvg-dynamic-port ssvg-dynamic-port-${port.direction}`,
              cx: port.point[0] - rect.x,
              cy: port.point[1] - rect.y,
              r: 3,
              'data-link-ref': port.link_ref,
              'data-port-direction': port.direction,
              'data-port-angle': port.angle_deg,
            }));
          }
        }

        if (readiness) {
          const indicator = svg('circle', {
            class: `ssvg-readiness-indicator ssvg-readiness-${readiness.status}`,
            cx: -rect.w / 2 + 8,
            cy: -rect.h / 2 + 8,
            r: 4,
            'data-readiness': readiness.status,
            'aria-label': readiness.ready ? 'Execution ready' : 'Execution incomplete',
          });
          const title = svg('title');
          title.textContent = readiness.ready
            ? 'Execution ready'
            : `Execution incomplete: ${readiness.diagnostics.join('; ')}`;
          indicator.append(title);
          group.append(indicator);
        }

        if ((editor.definitionFor(record)?.behavior ?? record.data?.behavior) === 'state_source') {
          const source = record.data?.source ?? {};
          let detail = '';
          if (source.mode === 'button') detail = `emit: ${String(source.value ?? '')}`;
          else if (source.mode === 'constant') {
            detail = (source.values ?? []).map(value => String(value)).join('  ');
          } else if (source.mode === 'toggle') {
            detail = source.current === true
              ? `ON → ${String(source.on_value ?? '')}`
              : `OFF → ${String(source.off_value ?? '')}`;
          } else if (source.mode === 'slider') {
            detail = `${String(source.value ?? 0)}  [${String(source.min ?? 0)}…${String(source.max ?? 1)}]`;
          }

          if (detail) {
            label.setAttribute('y', '-5');
            const detailNode = svg('text', {
              class: 'ssvg-source-detail',
              x: 0,
              y: 13,
              'data-source-detail-ref': record.id,
            });
            detailNode.textContent = detail;
            group.append(detailNode);
          }
        }
      },
    };
  },

  linkPresentation(editor, {
    link,
    sourceProjection,
    targetProjection,
    sourceVisual,
    targetVisual,
    fallbackPair,
  }) {
    if (!sourceProjection || !targetProjection) return null;
    if (sourceProjection.type !== targetProjection.type) return null;

    const grammar = editor.grammarFor(
      editor.index().get(link.source_ref)?.record,
    );
    const isFlow = link.link_type === 'flow';
    const isState = link.link_type === 'state_bind';
    if (!isFlow && !isState) return null;

    const pair = isFlow
      ? FloatingPorts.linkEndpointPair(
          editor.document,
          sourceProjection,
          grammar,
          link,
          sourceVisual,
          targetVisual,
          editor.geometry,
          fallbackPair,
        )
      : fallbackPair;

    return {
      pair,
      classes: [
        ...(isFlow ? ['ssvg-link-flowchart'] : []),
        ...(isState ? ['ssvg-link-state'] : []),
      ],
      markerEnd: 'url(#ssvg-flow-arrow)',
    };
  },

  openLink(editor, link, recordMap) {
    const source = recordMap.get(link.source_ref);
    const projection = source ? editor.projectionFor(source) : null;
    if (!source || !projection) return null;

    const canonical = CanonicalLinkAdapter.canonicalLink(editor.document, link.id);
    if (!canonical) return editor.setStatus('canonical flow Link does not resolve');

    const properties = canonical.property.value?.properties ?? {};
    const condition = properties.condition ?? null;
    const decisionSource = source.item_type === 'decision';
    const isDefault = condition?.default === true;

    return editor.openContextMenu({
      id: 'flow-link',
      kind: 'form',
      title: decisionSource ? 'Decision branch' : 'Flow link',
      data: { link_ref: link.id },
      fields: [
        { id: 'label', label: 'Label', type: 'text', value: properties.label ?? link.label ?? '' },
        ...(decisionSource ? [
          {
            id: 'branch_name',
            label: 'Branch name',
            type: 'text',
            value: properties.branch_name ?? '',
          },
          {
            id: 'predicate',
            label: 'Predicate AST (JSON)',
            type: 'textarea',
            value: !condition || isDefault ? '' : JSON.stringify(condition, null, 2),
            rows: 8,
            enabledWhen: values => values.is_default !== true,
          },
          {
            id: 'is_default',
            label: 'ELSE / default',
            type: 'checkbox',
            value: isDefault,
          },
        ] : []),
      ],
      submitLabel: 'Save',
      onSubmit: values => {
        try {
          if (decisionSource) {
            const isDefaultBranch = values.is_default === true;
            const predicateSource = String(values.predicate ?? '').trim();
            const predicate = isDefaultBranch ? null : JSON.parse(predicateSource || '{}');
            SemanticCommands.setDecisionBranch(
              editor.document,
              source,
              link.id,
              {
                name: values.branch_name,
                condition: predicate,
                is_default: isDefaultBranch,
              },
            );
          }
          CanonicalLinkAdapter.updateCanonicalProperties(editor.document, link.id, {
            label: String(values.label ?? ''),
          });
          editor.render();
          editor.setStatus(decisionSource ? 'decision branch updated' : 'flow Link updated');
          return true;
        } catch (error) {
          editor.diagnostics.captureError(error, 'flow_link_editor');
          editor.setStatus(error?.message ?? 'invalid flow Link');
          return false;
        }
      },
    });
  },
});
