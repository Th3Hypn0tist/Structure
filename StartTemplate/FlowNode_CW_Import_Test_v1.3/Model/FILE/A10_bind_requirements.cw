{
  "id": "#FILE:flowfixture:A10_bind_requirements",
  "name": "Check bind-point requirements",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_013",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A10_bind_requirements",
        "child_ref": "#FILE:flowfixture:A11_join_checks",
        "properties": {}
      }
    }
  ]
}
