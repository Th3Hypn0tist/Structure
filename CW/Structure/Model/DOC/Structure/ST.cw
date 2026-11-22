{
  "id": "#DOC:Structure:ST",
  "name": "Schema-, Timeline- ja VALUE-kohdistusnäytöt — Documentation",
  "entity_type_ref": "doc",
  "status": "unlocked",
  "properties": [
    {
      "id": "ASSET",
      "property_type_ref": "file",
      "ruleset_ref": "RULESET_FILE",
      "status": "unlocked",
      "value": {
        "filename": "Assets/DOC/%23DOC%3AStructure%3AST.json",
        "properties": {}
      },
      "metadata": {
        "migration_from_legacy": "RULESET_ASSET",
        "representation_type_ref": "comment",
        "previous_property_ref": "REPRESENTATION"
      }
    },
    {
      "id": "LINK_DOC_REFERENCE_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "documentation_reference",
        "parent_ref": "#DOC:Structure:ST",
        "child_ref": "#ABS:Structure:ST",
        "properties": {}
      }
    },
    {
      "id": "LINK_DOC_REFERENCE_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK",
      "status": "unlocked",
      "value": {
        "link_type_ref": "documentation_reference",
        "parent_ref": "#DOC:Structure:ST",
        "child_ref": "#CTRCT:Structure:ST",
        "properties": {}
      }
    }
  ]
}
