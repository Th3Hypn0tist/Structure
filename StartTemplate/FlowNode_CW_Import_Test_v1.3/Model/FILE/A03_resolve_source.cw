{
  "id": "#FILE:flowfixture:A03_resolve_source",
  "name": "Resolve source anchor capability",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A03_resolve_source",
        "child_ref": "#FILE:flowfixture:A04_resolve_projection",
        "properties": {}
      }
    }
  ]
}
