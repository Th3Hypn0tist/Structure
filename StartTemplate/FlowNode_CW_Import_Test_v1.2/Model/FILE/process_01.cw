{
  "id": "#FILE:fixture:process_01",
  "name": "Resolve source capability",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:process_01",
        "child_ref": "#FILE:fixture:decision_01",
        "properties": {}
      }
    }
  ]
}
