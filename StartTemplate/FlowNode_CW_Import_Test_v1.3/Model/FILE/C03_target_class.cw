{
  "id": "#FILE:flowfixture:C03_target_class",
  "name": "Target class?",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "decision"
    }
  },
  "properties": [
    {
      "id": "LINK_052",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C03_target_class",
        "child_ref": "#FILE:flowfixture:C04_schema_row",
        "properties": {
          "branch_name": "row"
        }
      }
    },
    {
      "id": "LINK_053",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C03_target_class",
        "child_ref": "#FILE:flowfixture:C05_schema_value",
        "properties": {
          "branch_name": "value"
        }
      }
    }
  ]
}
