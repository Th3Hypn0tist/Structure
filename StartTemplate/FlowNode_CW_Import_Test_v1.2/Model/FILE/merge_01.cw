{
  "id": "#FILE:fixture:merge_01",
  "name": "Merge candidate construction",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "merge"
    }
  },
  "properties": [
    {
      "id": "LINK_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:merge_01",
        "child_ref": "#FILE:fixture:process_02",
        "properties": {}
      }
    }
  ]
}
