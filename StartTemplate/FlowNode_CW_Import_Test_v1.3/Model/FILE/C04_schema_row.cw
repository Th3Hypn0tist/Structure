{
  "id": "#FILE:flowfixture:C04_schema_row",
  "name": "Schema Property row → Relation target",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_054",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C04_schema_row",
        "child_ref": "#FILE:flowfixture:C06_merge",
        "properties": {}
      }
    }
  ]
}
