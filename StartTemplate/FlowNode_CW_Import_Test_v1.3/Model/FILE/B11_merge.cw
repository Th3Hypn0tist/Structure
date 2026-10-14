{
  "id": "#FILE:flowfixture:B11_merge",
  "name": "Merge interaction result",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "merge"
    }
  },
  "properties": [
    {
      "id": "LINK_047",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B11_merge",
        "child_ref": "#FILE:flowfixture:B12_validate",
        "properties": {}
      }
    }
  ]
}
