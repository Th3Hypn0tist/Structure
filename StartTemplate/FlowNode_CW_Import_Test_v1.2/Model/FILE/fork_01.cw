{
  "id": "#FILE:fixture:fork_01",
  "name": "Fork candidate routes",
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
        "parent_ref": "#FILE:fixture:fork_01",
        "child_ref": "#FILE:fixture:subprocess_01",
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
        "parent_ref": "#FILE:fixture:fork_01",
        "child_ref": "#FILE:fixture:delay_01",
        "properties": {}
      }
    }
  ]
}
