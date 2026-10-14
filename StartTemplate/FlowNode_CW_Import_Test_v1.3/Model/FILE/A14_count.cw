{
  "id": "#FILE:flowfixture:A14_count",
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
      "id": "LINK_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A14_count",
        "child_ref": "#FILE:flowfixture:A27_reject",
        "properties": {
          "branch_name": "zero",
          "condition": {
            "default": true
          }
        }
      }
    },
    {
      "id": "LINK_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A14_count",
        "child_ref": "#FILE:flowfixture:A15_one",
        "properties": {
          "branch_name": "one"
        }
      }
    },
    {
      "id": "LINK_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A14_count",
        "child_ref": "#FILE:flowfixture:A16_many",
        "properties": {
          "branch_name": "many"
        }
      }
    }
  ]
}
