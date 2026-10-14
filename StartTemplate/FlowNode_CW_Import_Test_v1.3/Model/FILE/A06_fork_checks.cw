{
  "id": "#FILE:flowfixture:A06_fork_checks",
  "name": "Fork validity checks",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "fork"
    }
  },
  "properties": [
    {
      "id": "LINK_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A06_fork_checks",
        "child_ref": "#FILE:flowfixture:A07_filter_types",
        "properties": {}
      }
    },
    {
      "id": "LINK_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A06_fork_checks",
        "child_ref": "#FILE:flowfixture:A08_source_capacity",
        "properties": {}
      }
    },
    {
      "id": "LINK_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A06_fork_checks",
        "child_ref": "#FILE:flowfixture:A09_target_capacity",
        "properties": {}
      }
    },
    {
      "id": "LINK_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:A06_fork_checks",
        "child_ref": "#FILE:flowfixture:A10_bind_requirements",
        "properties": {}
      }
    }
  ]
}
