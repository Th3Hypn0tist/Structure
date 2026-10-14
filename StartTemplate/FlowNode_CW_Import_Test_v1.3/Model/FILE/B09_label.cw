{
  "id": "#FILE:flowfixture:B09_label",
  "name": "Update projection origin",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "process"
    }
  },
  "properties": [
    {
      "id": "LINK_045",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B09_label",
        "child_ref": "#FILE:flowfixture:B11_merge",
        "properties": {}
      }
    }
  ]
}
