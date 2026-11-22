{
  "id": "#ABS:Structure:ST",
  "name": "Schema-, Timeline- ja VALUE-kohdistusnäytöt",
  "entity_type_ref": "abs",
  "status": "unlocked",
  "properties": [
    {
      "id": "LINK_ABS_TO_MEMBER_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:ST",
        "parent_ref": "#ABS:Structure:ST",
        "child_ref": "#CTRCT:Structure:ST",
        "properties": {}
      }
    },
    {
      "id": "LINK_ABS_TO_MEMBER_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:ST",
        "parent_ref": "#ABS:Structure:ST",
        "child_ref": "#DOC:Structure:ST",
        "properties": {}
      }
    }
  ]
}
