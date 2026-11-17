{
  "id": "#ABS:Structure:PR",
  "name": "Projektioinstanssien elinkaari",
  "entity_type_ref": "ABS",
  "status": "unlocked",
  "properties": [
    {
      "id": "MEMBERS",
      "property_type_ref": "members",
      "ruleset_ref": "RULESET_MEMBERS",
      "status": "unlocked",
      "value": {
        "member_refs": [
          "#CTRCT:Structure:PR",
          "#DOC:Structure:PR"
        ],
        "properties": {}
      }
    },
    {
      "id": "DATA_EXPLICIT_SPACE_DELETE_APPROVAL",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "boolean",
        "value": null,
        "properties": {}
      }
    },
    {
      "id": "FUNCTION_MAY_DELETE_PROJECTION_SPACE",
      "property_type_ref": "function",
      "ruleset_ref": "RULESET_FUNCTION",
      "status": "unlocked",
      "value": {
        "function_type_ref": "policy_predicate",
        "input_refs": [
          "DATA_EXPLICIT_SPACE_DELETE_APPROVAL"
        ],
        "output_refs": [],
        "logic": {
          "primitive_set_ref": "CW_LOGIC_PRIMITIVES",
          "body": [
            {
              "op": "if",
              "condition": {
                "op": "eq",
                "left": {
                  "op": "read",
                  "source": {
                    "ref": "DATA_EXPLICIT_SPACE_DELETE_APPROVAL"
                  }
                },
                "right": {
                  "literal": true
                }
              },
              "then": [
                {
                  "op": "return",
                  "value": {
                    "literal": true
                  }
                }
              ],
              "else": [
                {
                  "op": "return",
                  "value": {
                    "literal": false
                  }
                }
              ]
            }
          ]
        },
        "properties": {}
      }
    }
  ]
}
