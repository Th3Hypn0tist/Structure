import { FLOWCHART_ANCHORS } from './catalog.js';

const generalRules = Object.freeze(Object.fromEntries(
  FLOWCHART_ANCHORS.map(side => [side, {
    link: true,
    link_type: 'parent',
    accept_link_types: ['parent'],
    targeting: { minRadius: 3, maxRadius: 7, competitionScale: 0.25 },
  }]),
));

export const GeneralNodeGroup = Object.freeze({
  id: 'general',
  label: 'General nodes',
  creation: {
    routes: [
      {
        target_group: 'general',
        relation: 'parent',
        direction: 'outgoing',
        layout_topology: true,
      },
    ],
  },
  types: ['general'],
  item_types: {
    general: {
      node_group_ref: 'general',
      node_class: 'general',
      anchors: [...FLOWCHART_ANCHORS],
      anchor_rules: generalRules,
      allowed_children: ['general'],
      behavior: 'general',
      node_flow_type: {
        type_ref: 'general',
        accepts: [],
      },
      defaults: {
        label: 'General',
        data: { behavior: 'general' },
      },
      editor_fields: [],
    },
  },
});
