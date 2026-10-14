{
  "id": "#FILE:flowfixture:C06_merge",
  "name": "Merge explicit target class",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "merge"
    }
  },
  "properties": [
    {
      "id": "LINK_056",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C06_merge",
        "child_ref": "#FILE:flowfixture:C07_output",
        "properties": {}
      }
    }
  ]
}
