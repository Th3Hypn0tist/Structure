{
  "id": "#FILE:fixture:input_01",
  "name": "Input",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "input"
    }
  },
  "properties": [
    {
      "id": "LINK_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:input_01",
        "child_ref": "#FILE:fixture:process_01",
        "properties": {}
      }
    }
  ]
}
