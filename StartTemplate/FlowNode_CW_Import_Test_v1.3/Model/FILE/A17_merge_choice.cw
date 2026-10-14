{
  "id": "#FILE:flowfixture:A17_merge_choice",
  "name": "Merge candidate choice",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "merge"
    }
  },
  "properties": [
    {
      "id": "LINK_022",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A17_merge_choice",
        "child_ref": "#FILE:flowfixture:A18_bind_point",
        "properties": {}
      }
    }
  ]
}
