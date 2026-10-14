{
  "id": "#FILE:fixture:subprocess_01",
  "name": "Choose explicit candidate",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "subprocess"
    }
  },
  "properties": [
    {
      "id": "LINK_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:subprocess_01",
        "child_ref": "#FILE:fixture:merge_01",
        "properties": {}
      }
    }
  ]
}
