{
  "id": "#FILE:fixture:delay_02",
  "name": "Resolve bind point if required",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "delay"
    }
  },
  "properties": [
    {
      "id": "LINK_016",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:delay_02",
        "child_ref": "#FILE:fixture:output_01",
        "properties": {}
      }
    }
  ]
}
