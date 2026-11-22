{
  "id": "#ABS:Structure:PR",
  "name": "Projektioinstanssien elinkaari",
  "entity_type_ref": "abs",
  "status": "unlocked",
  "properties": [
    {
      "id": "LINK_ABS_TO_MEMBER_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:PR",
        "parent_ref": "#ABS:Structure:PR",
        "child_ref": "#CTRCT:Structure:PR",
        "properties": {}
      }
    },
    {
      "id": "LINK_ABS_TO_MEMBER_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:PR",
        "parent_ref": "#ABS:Structure:PR",
        "child_ref": "#DOC:Structure:PR",
        "properties": {}
      }
    }
  ]
}
