{
  "id": "#FILE:flowfixture:A11_join_checks",
  "name": "Join validity checks",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "join"
    }
  },
  "properties": [
    {
      "id": "LINK_014",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A11_join_checks",
        "child_ref": "#FILE:flowfixture:A12_delay_targeting",
        "properties": {}
      }
    }
  ]
}
