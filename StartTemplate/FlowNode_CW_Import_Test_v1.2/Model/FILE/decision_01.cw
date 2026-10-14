{
  "id": "#FILE:fixture:decision_01",
  "name": "Candidate count?",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "decision"
    }
  },
  "properties": [
    {
      "id": "LINK_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:decision_01",
        "child_ref": "#FILE:fixture:fork_01",
        "properties": {
          "branch_name": "candidate"
        }
      }
    },
    {
      "id": "LINK_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:fixture:decision_01",
        "child_ref": "#FILE:fixture:join_01",
        "properties": {
          "branch_name": "reject",
          "condition": {
            "default": true
          }
        }
      }
    }
  ]
}
