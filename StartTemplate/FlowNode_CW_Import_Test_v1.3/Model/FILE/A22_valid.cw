{
  "id": "#FILE:flowfixture:A22_valid",
  "name": "Candidate valid?",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "decision"
    }
  },
  "properties": [
    {
      "id": "LINK_027",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A22_valid",
        "child_ref": "#FILE:flowfixture:A27_reject",
        "properties": {
          "branch_name": "invalid",
          "condition": {
            "default": true
          }
        }
      }
    },
    {
      "id": "LINK_028",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A22_valid",
        "child_ref": "#FILE:flowfixture:A23_commit",
        "properties": {
          "branch_name": "valid"
        }
      }
    }
  ]
}
