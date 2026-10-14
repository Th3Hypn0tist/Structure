{
  "id": "#FILE:flowfixture:B01_start",
  "name": "Existing target / rewire",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "start"
    }
  },
  "properties": [
    {
      "id": "LINK_032",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B01_start",
        "child_ref": "#FILE:flowfixture:B02_input",
        "properties": {}
      }
    }
  ]
}
