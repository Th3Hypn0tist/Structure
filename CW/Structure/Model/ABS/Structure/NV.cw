{
  "id": "#ABS:Structure:NV",
  "name": "Kamera, navigointi ja hierarkiaselailu",
  "entity_type_ref": "abs",
  "status": "unlocked",
  "properties": [
    {
      "id": "LINK_ABS_TO_MEMBER_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:NV",
        "parent_ref": "#ABS:Structure:NV",
        "child_ref": "#CTRCT:Structure:NV",
        "properties": {}
      }
    },
    {
      "id": "LINK_ABS_TO_MEMBER_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "#ABS:Structure:NV",
        "parent_ref": "#ABS:Structure:NV",
        "child_ref": "#DOC:Structure:NV",
        "properties": {}
      }
    }
  ]
}
