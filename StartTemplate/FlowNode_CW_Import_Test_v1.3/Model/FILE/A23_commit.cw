{
  "id": "#FILE:flowfixture:A23_commit",
  "name": "Commit canonical CW",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_029",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A23_commit",
        "child_ref": "#FILE:flowfixture:A24_rebuild",
        "properties": {}
      }
    }
  ]
}
