{
  "id": "#FILE:flowfixture:C01_start",
  "name": "StateBind targeting",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "start"
    }
  },
  "properties": [
    {
      "id": "LINK_050",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C01_start",
        "child_ref": "#FILE:flowfixture:C02_input",
        "properties": {}
      }
    }
  ]
}
