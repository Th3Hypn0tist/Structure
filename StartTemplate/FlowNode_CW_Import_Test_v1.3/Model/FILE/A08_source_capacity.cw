{
  "id": "#FILE:flowfixture:A08_source_capacity",
  "name": "Check source capacity",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A08_source_capacity",
        "child_ref": "#FILE:flowfixture:A11_join_checks",
        "properties": {}
      }
    }
  ]
}
