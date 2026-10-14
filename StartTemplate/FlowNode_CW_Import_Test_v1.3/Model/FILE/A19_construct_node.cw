{
  "id": "#FILE:flowfixture:A19_construct_node",
  "name": "Construct candidate node",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_024",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A19_construct_node",
        "child_ref": "#FILE:flowfixture:A20_construct_link",
        "properties": {}
      }
    }
  ]
}
