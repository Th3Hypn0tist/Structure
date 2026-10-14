{
  "id": "#FILE:fixture:button_01",
  "name": "Button state source",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "button"
    }
  },
  "properties": [
    {
      "id": "LINK_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:fixture:button_01",
        "child_ref": "#FILE:fixture:decision_01",
        "properties": {
          "bind_point_ref": "condition"
        }
      }
    }
  ]
}
