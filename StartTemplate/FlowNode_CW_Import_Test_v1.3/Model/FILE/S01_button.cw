{
  "id": "#FILE:flowfixture:S01_button",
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
      "id": "LINK_058",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:flowfixture:S01_button",
        "child_ref": "#FILE:flowfixture:A14_count",
        "properties": {
          "bind_point_ref": "condition"
        }
      }
    }
  ]
}
