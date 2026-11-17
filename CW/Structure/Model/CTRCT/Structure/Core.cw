{
  "id": "#CTRCT:Structure:Core",
  "name": "Structure — architecture and authority contract",
  "entity_type_ref": "CTRCT",
  "status": "unlocked",
  "properties": [
    {
      "id": "MEMBERS",
      "property_type_ref": "members",
      "ruleset_ref": "RULESET_MEMBERS",
      "status": "unlocked",
      "value": {
        "member_refs": [
          "#ABS:Structure"
        ],
        "properties": {}
      }
    },
    {
      "id": "SEMANTIC_AUTHORITY",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Canonical CW is the only semantic source of truth. Projection and scene geometry have no independent semantic authority.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "CW_WRITER",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "A single reserved CW writer commits accepted changes immediately; readers are read-only or use a distinct CW copy.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "CIC_BOUNDARY",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "CIC, CodeParser, semantic Solver and code import remain external to the new Structure implementation.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "SCENE_CARDINALITY",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "One scene and camera compose both 2D and 3D; StructureTree is 3D-only.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "PROJECTIONSPACE_KEY",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Personal ProjectionSpace is keyed by exact CW identity and survives CW absence/deletion until separate explicit cleanup. Duplication of CW does not copy personal projections.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "ENTITY_LOCATION",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Each Entity has one canonical relative Transform Property; changing a node's location commits one CW mutation, independent of selected topology.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "LAYOUT_PROJECTION_ONLY",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Auto Align and layout handle modify only projection layout; they never rewrite canonical Entity Transform.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "EXACT_IDENTITY_COLLAPSE",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "== may collapse render occurrences of exactly the same canonical Entity identity to a derived centroid; the collapsed occurrence is read-only and does not merge canonical Entities.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "STANDALONE_HOST",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Standalone network bind defaults to 0.0.0.0 due to verified WSL operational requirement; future AIGMos expose can use 127.0.0.1 when local topology permits.",
          "state": "locked"
        },
        "properties": {}
      }
    },
    {
      "id": "PROJECTION_ROOT_ORPHAN",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_architecture_rule",
        "value": {
          "rule": "Delete Entity and its incident Link Properties atomically. Preserve surviving children and promote orphan chain heads to same-Scene projection roots without renaming canonical Entity ids.",
          "state": "locked"
        },
        "properties": {}
      }
    }
  ]
}
