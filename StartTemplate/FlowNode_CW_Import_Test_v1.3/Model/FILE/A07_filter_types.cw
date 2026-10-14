{
  "id": "#FILE:flowfixture:A07_filter_types",
  "name": "Filter creatable target types",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A07_filter_types",
        "child_ref": "#FILE:flowfixture:A11_join_checks",
        "properties": {}
      }
    }
  ]
}
