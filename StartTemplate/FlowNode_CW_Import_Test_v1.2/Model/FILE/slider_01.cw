{
  "id": "#FILE:fixture:slider_01",
  "name": "Slider state source",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "slider"
    }
  },
  "properties": [
    {
      "id": "LINK_021",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:fixture:slider_01",
        "child_ref": "#FILE:fixture:delay_02",
        "properties": {
          "bind_point_ref": "duration"
        }
      }
    }
  ]
}
