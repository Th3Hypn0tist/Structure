{
  "id": "#FILE:flowfixture:A21_validate",
  "name": "Validate pinned specification closure",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_026",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A21_validate",
        "child_ref": "#FILE:flowfixture:A22_valid",
        "properties": {}
      }
    }
  ]
}
