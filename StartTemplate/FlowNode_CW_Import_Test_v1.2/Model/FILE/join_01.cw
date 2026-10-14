{
  "id": "#FILE:fixture:join_01",
  "name": "Join validation paths",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "join"
    }
  },
  "properties": [
    {
      "id": "LINK_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:join_01",
        "child_ref": "#FILE:fixture:delay_02",
        "properties": {}
      }
    }
  ]
}
