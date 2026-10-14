{
  "id": "#FILE:fixture:decision_02",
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
      "id": "LINK_013",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:decision_02",
        "child_ref": "#FILE:fixture:join_01",
        "properties": {
          "branch_name": "valid"
        }
      }
    },
    {
      "id": "LINK_014",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:decision_02",
        "child_ref": "#FILE:fixture:terminal_01",
        "properties": {
          "branch_name": "invalid",
          "condition": {
            "default": true
          }
        }
      }
    }
  ]
}
