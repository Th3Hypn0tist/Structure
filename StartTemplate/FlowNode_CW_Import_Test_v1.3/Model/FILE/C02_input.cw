{
  "id": "#FILE:flowfixture:C02_input",
  "name": "Drag State source",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "input"
    }
  },
  "properties": [
    {
      "id": "LINK_051",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:C02_input",
        "child_ref": "#FILE:flowfixture:C03_target_class",
        "properties": {}
      }
    }
  ]
}
