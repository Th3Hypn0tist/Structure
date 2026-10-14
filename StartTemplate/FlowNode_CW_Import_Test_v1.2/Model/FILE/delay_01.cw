{
  "id": "#FILE:fixture:delay_01",
  "name": "Wait / debounce",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "delay"
    }
  },
  "properties": [
    {
      "id": "LINK_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:delay_01",
        "child_ref": "#FILE:fixture:merge_01",
        "properties": {}
      }
    }
  ]
}
