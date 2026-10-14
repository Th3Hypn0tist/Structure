{
  "format": {
    "contract_format": "CANONICAL_CONTRACT",
    "format_version": "2.5.0"
  },
  "identity": {
    "id": "FLOWNODE_CW_IMPORT_TEST",
    "name": "FlowNode CW Import Test",
    "type": "system_architecture",
    "version": "1.2.0"
  },
  "specification_ref": "LOCAL_FORMAT:Format",
  "status": "unlocked",
  "purpose": "Structure dogfood fixture for explicit Flowchart node types and complete interaction/mutation-flow inspection.",
  "entities": [],
  "shards": [
    {
      "entity_ref": "#FILE:fixture:start_01",
      "artifact_ref": "FILE/start_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:input_01",
      "artifact_ref": "FILE/input_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:process_01",
      "artifact_ref": "FILE/process_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:decision_01",
      "artifact_ref": "FILE/decision_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:fork_01",
      "artifact_ref": "FILE/fork_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:subprocess_01",
      "artifact_ref": "FILE/subprocess_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:delay_01",
      "artifact_ref": "FILE/delay_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:merge_01",
      "artifact_ref": "FILE/merge_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:process_02",
      "artifact_ref": "FILE/process_02.cw"
    },
    {
      "entity_ref": "#FILE:fixture:process_03",
      "artifact_ref": "FILE/process_03.cw"
    },
    {
      "entity_ref": "#FILE:fixture:decision_02",
      "artifact_ref": "FILE/decision_02.cw"
    },
    {
      "entity_ref": "#FILE:fixture:join_01",
      "artifact_ref": "FILE/join_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:delay_02",
      "artifact_ref": "FILE/delay_02.cw"
    },
    {
      "entity_ref": "#FILE:fixture:output_01",
      "artifact_ref": "FILE/output_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:end_01",
      "artifact_ref": "FILE/end_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:terminal_01",
      "artifact_ref": "FILE/terminal_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:button_01",
      "artifact_ref": "FILE/button_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:constant_01",
      "artifact_ref": "FILE/constant_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:toggle_01",
      "artifact_ref": "FILE/toggle_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:slider_01",
      "artifact_ref": "FILE/slider_01.cw"
    },
    {
      "entity_ref": "#FILE:fixture:general_01",
      "artifact_ref": "FILE/general_01.cw"
    }
  ],
  "constraints": {
    "invariants": [
      {
        "id": "FIXTURE_NODE_FLOW_EXPLICIT",
        "rule": "Every fixture Entity carries explicit metadata.structure.node_flow_type_ref."
      },
      {
        "id": "FIXTURE_MASTER_LINK_HIERARCHY_ONLY",
        "rule": "Master/primary Link selection is hierarchy-only and never node-flow typing authority."
      },
      {
        "id": "FIXTURE_FLOW_STATE_ORTHOGONAL",
        "rule": "flow and state_bind remain orthogonal semantic planes."
      }
    ]
  },
  "references": [],
  "gaps": [],
  "prose": {
    "summary": "Fixture using every registered Flow and State profile plus a genuine General node.",
    "notes": "terminal is included as imported non-creatable coverage."
  }
}
