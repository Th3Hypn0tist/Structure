{
  "id": "#FILE:flowfixture:A12_delay_targeting",
  "name": "Density-adaptive target acquisition",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "delay"
    }
  },
  "properties": [
    {
      "id": "LINK_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A12_delay_targeting",
        "child_ref": "#FILE:flowfixture:A13_candidate_set",
        "properties": {}
      }
    }
  ]
}
