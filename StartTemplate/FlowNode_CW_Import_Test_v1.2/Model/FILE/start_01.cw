{
  "id": "#FILE:fixture:start_01",
  "name": "Start",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "start"
    }
  },
  "properties": [
    {
      "id": "LINK_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:start_01",
        "child_ref": "#FILE:fixture:input_01",
        "properties": {}
      }
    }
  ]
}
