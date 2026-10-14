{
  "id": "#FILE:flowfixture:A13_candidate_set",
  "name": "Produce valid candidate set",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_016",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A13_candidate_set",
        "child_ref": "#FILE:flowfixture:A14_count",
        "properties": {}
      }
    }
  ]
}
