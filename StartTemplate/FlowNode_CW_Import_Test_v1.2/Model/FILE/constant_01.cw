{
  "id": "#FILE:fixture:constant_01",
  "name": "Constant state source",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "constant"
    }
  },
  "properties": [
    {
      "id": "LINK_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:fixture:constant_01",
        "child_ref": "#FILE:fixture:delay_01",
        "properties": {
          "bind_point_ref": "duration"
        }
      }
    }
  ]
}
