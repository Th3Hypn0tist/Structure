{
  "id": "#FILE:flowfixture:S02_constant",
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
      "id": "LINK_059",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:flowfixture:S02_constant",
        "child_ref": "#FILE:flowfixture:A12_delay_targeting",
        "properties": {
          "bind_point_ref": "duration"
        }
      }
    }
  ]
}
