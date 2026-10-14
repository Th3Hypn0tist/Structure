{
  "id": "#FILE:fixture:process_02",
  "name": "Build candidate canonical mutation",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:process_02",
        "child_ref": "#FILE:fixture:process_03",
        "properties": {}
      }
    }
  ]
}
