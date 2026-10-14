{
  "id": "#FILE:flowfixture:A05_resolve_routes",
  "name": "Resolve creation routes",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A05_resolve_routes",
        "child_ref": "#FILE:flowfixture:A06_fork_checks",
        "properties": {}
      }
    }
  ]
}
