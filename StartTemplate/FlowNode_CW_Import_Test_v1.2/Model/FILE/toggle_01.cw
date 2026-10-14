{
  "id": "#FILE:fixture:toggle_01",
  "name": "Toggle state source",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "toggle"
    }
  },
  "properties": [
    {
      "id": "LINK_020",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:fixture:toggle_01",
        "child_ref": "#FILE:fixture:decision_02",
        "properties": {
          "bind_point_ref": "condition"
        }
      }
    }
  ]
}
