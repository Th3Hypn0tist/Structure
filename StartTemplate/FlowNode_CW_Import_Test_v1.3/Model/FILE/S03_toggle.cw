{
  "id": "#FILE:flowfixture:S03_toggle",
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
      "id": "LINK_060",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:flowfixture:S03_toggle",
        "child_ref": "#FILE:flowfixture:A22_valid",
        "properties": {
          "bind_point_ref": "condition"
        }
      }
    }
  ]
}
