{
  "id": "#FILE:flowfixture:B04_mode",
  "name": "Gesture mode?",
  "entity_type_ref": "FILE",
  "status": "unlocked",
  "metadata": {
    "structure": {
      "node_flow_type_ref": "decision"
    }
  },
  "properties": [
    {
      "id": "LINK_035",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B05_link",
        "properties": {
          "branch_name": "anchor_to_existing"
        }
      }
    },
    {
      "id": "LINK_036",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B06_rewire",
        "properties": {
          "branch_name": "rewire"
        }
      }
    },
    {
      "id": "LINK_037",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B07_drag",
        "properties": {
          "branch_name": "node_drag"
        }
      }
    },
    {
      "id": "LINK_038",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B08_layout",
        "properties": {
          "branch_name": "layout_handle"
        }
      }
    },
    {
      "id": "LINK_039",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B09_label",
        "properties": {
          "branch_name": "projection_label"
        }
      }
    },
    {
      "id": "LINK_040",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_FLOW",
      "status": "unlocked",
      "value": {
        "link_type_ref": "flow",
        "parent_ref": "#FILE:flowfixture:B04_mode",
        "child_ref": "#FILE:flowfixture:B10_reorder",
        "properties": {
          "branch_name": "reorder"
        }
      }
    }
  ]
}
