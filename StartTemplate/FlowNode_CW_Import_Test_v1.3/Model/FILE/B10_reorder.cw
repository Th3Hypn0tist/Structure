{
  "id": "#FILE:flowfixture:B10_reorder",
  "name": "Update projection order",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_046",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B10_reorder",
        "child_ref": "#FILE:flowfixture:B11_merge",
        "properties": {}
      }
    }
  ]
}
