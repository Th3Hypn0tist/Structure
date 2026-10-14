{
  "id": "#FILE:flowfixture:A15_one",
  "name": "Select only candidate",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_020",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A15_one",
        "child_ref": "#FILE:flowfixture:A17_merge_choice",
        "properties": {}
      }
    }
  ]
}
