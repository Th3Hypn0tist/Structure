{
  "id": "#FILE:flowfixture:A18_bind_point",
  "name": "Resolve bind point if required",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_023",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A18_bind_point",
        "child_ref": "#FILE:flowfixture:A19_construct_node",
        "properties": {}
      }
    }
  ]
}
