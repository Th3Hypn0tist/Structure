{
  "id": "#ABS:Structure:LK",
  "name": "Link-mekanismi kokonaisuudessaan",
  "entity_type_ref": "abs",
  "status": "unlocked",
  "properties": [
    {
      "id": "LINK_ABS_TO_MEMBER_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:LK",
        "parent_ref": "#ABS:Structure:LK",
        "child_ref": "#CTRCT:Structure:LK",
        "properties": {}
      }
    },
    {
      "id": "LINK_ABS_TO_MEMBER_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:LK",
        "parent_ref": "#ABS:Structure:LK",
        "child_ref": "#DOC:Structure:LK",
        "properties": {}
      }
    }
  ]
}
