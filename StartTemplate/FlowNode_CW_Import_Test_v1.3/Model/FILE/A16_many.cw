{
  "id": "#FILE:flowfixture:A16_many",
  "name": "Open explicit node-type choice",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "subprocess"
    }
  },
  "properties": [
    {
      "id": "LINK_021",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A16_many",
        "child_ref": "#FILE:flowfixture:A17_merge_choice",
        "properties": {}
      }
    }
  ]
}
