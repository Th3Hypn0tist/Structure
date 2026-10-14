{
  "id": "#FILE:flowfixture:S04_slider",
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
      "id": "LINK_061",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_STATE_BIND",
      "status": "unlocked",
      "value": {
        "link_type_ref": "state_bind",
        "parent_ref": "#FILE:flowfixture:S04_slider",
        "child_ref": "#FILE:flowfixture:A12_delay_targeting",
        "properties": {
          "bind_point_ref": "duration_2"
        }
      }
    }
  ]
}
