{
  "id": "#ABS:Structure:RS",
  "name": "Editointitilat, revisiot ja toipuminen",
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
          "#CTRCT:Structure:RS",
          "#DOC:Structure:RS"
        ],
        "properties": {}
      }
    },
    {
      "id": "DATA_EXPECTED_CW_REVISION",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "string",
        "value": null,
        "properties": {}
      }
    },
    {
      "id": "DATA_ACCEPTED_CW_REVISION",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "string",
        "value": null,
        "properties": {}
      }
    },
    {
      "id": "FUNCTION_CW_REVISION_MATCHES",
      "property_type_ref": "function",
      "ruleset_ref": "RULESET_FUNCTION",
      "status": "unlocked",
      "value": {
        "function_type_ref": "revision_precondition",
        "input_refs": [
          "DATA_EXPECTED_CW_REVISION",
          "DATA_ACCEPTED_CW_REVISION"
        ],
        "output_refs": [],
        "logic": {
          "primitive_set_ref": "CW_LOGIC_PRIMITIVES",
          "body": [
            {
              "op": "return",
              "value": {
                "op": "eq",
                "left": {
                  "op": "read",
                  "source": {
                    "ref": "DATA_EXPECTED_CW_REVISION"
                  }
                },
                "right": {
                  "op": "read",
                  "source": {
                    "ref": "DATA_ACCEPTED_CW_REVISION"
                  }
                }
              }
            }
          ]
        },
        "properties": {}
      }
    }
  ]
}
