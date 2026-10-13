// Flowchart-specific editor capability.

import { CanonicalLinkAdapter } from '../../core/canonical_link_adapter.js';
import { SemanticCommands } from '../../core/semantic_commands.js';

export const FlowchartEditor = Object.freeze({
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
