{
  "id": "#CTRCT:Structure:FL",
  "name": "Flowchartin visualisointi ja authoring — Requirements contract",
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
          "#ABS:Structure:FL"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-001",
          "name": "Flowchart grammar",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Valitse Flowchart topologia/layout",
          "behavior_or_output": "Näytä flowchart-tyylinen geometria",
          "critical_constraints": "Ei omaa semanttista editorimoottoria",
          "acceptance_observation": "Nodejen yhteiset CRUD-toiminnot käytössä",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-002",
          "name": "Flow node visual profile",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Luo tai valitse flow node",
          "behavior_or_output": "Piirrä eksplisiittisen node_flow_type-arvon mukainen profiili",
          "critical_constraints": "Ei päätellä tyyppejä muodon/nimen perusteella",
          "acceptance_observation": "Profiili vastaa dataa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-003",
          "name": "Flow Link",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Yhdistä flow-nodeja",
          "behavior_or_output": "Käytä kanonista Link Propertyä",
          "critical_constraints": "Flow kuuluu eksplisiittisiin managed typeihin",
          "acceptance_observation": "Viiva ja endpointit oikeat",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-004",
          "name": "StateBind Link visual",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "State-profiilien linkkien esitys",
          "behavior_or_output": "Näytä erillisenä Link-tyyppinä",
          "critical_constraints": "Ei VALUE:n kanonisointia",
          "acceptance_observation": "Linkin Property-endpoint säilyy",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-005",
          "name": "Node candidate compatibility",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Drag Add Link",
          "behavior_or_output": "Näytä eksplisiittisen node_flow_type:n kanssa sopivat ehdokkaat",
          "critical_constraints": "Ei keksitä sääntöjä, olemassa olevan profiloidun mallin mukaan",
          "acceptance_observation": "Väärän profiilin target ei tule suositeltuna",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-006",
          "name": "Decision-porttien näkyvyys",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Valitse Decision-node",
          "behavior_or_output": "Näytä named branch output anchor -setit",
          "critical_constraints": "Branch ID ei tule geometriasta",
          "acceptance_observation": "Portit oikeilla tunnisteilla",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-007",
          "name": "Decision branch name edit",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Inspector / branch label",
          "behavior_or_output": "Muokkaa nimettyä haaraa eksplisiittisesti",
          "critical_constraints": "Porttien nimet eivät perustu automaattisesti positioon",
          "acceptance_observation": "Tunniste säilyy layout-vaihdossa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-008",
          "name": "Decision branch orientation",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Kierrä/siirrä Decision",
          "behavior_or_output": "Sijoita portit valitun orientationin mukaan",
          "critical_constraints": "Semanttinen branch identity vakio",
          "acceptance_observation": "Kytkennät pysyvät haaroissa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-009",
          "name": "Decision predicate metadata edit",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Inspector / predicate",
          "behavior_or_output": "Muokkaa olemassa olevaa eksplisiittistä kenttää",
          "critical_constraints": "Ei suoritusta eikä epäselvää free-text inferenceä",
          "acceptance_observation": "Tallentunut metadata vastaa inputtia",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-010",
          "name": "Input-node profiili",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Node palette",
          "behavior_or_output": "Näytä Input tunnistettavana profilina",
          "critical_constraints": "Ei tässä scopessa state injection -ajoa",
          "acceptance_observation": "Inspector näyttää profiilille kuuluvat kentät",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-011",
          "name": "Mutation-node profiili",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Node palette",
          "behavior_or_output": "Näytä Mutationin visuaalinen merkitys",
          "critical_constraints": "Ei aktiivisen JSON staten editointia/suoritusta",
          "acceptance_observation": "Nodejen liittäminen toimii",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-012",
          "name": "Math-node profiili",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Node palette",
          "behavior_or_output": "Näytä Math sisältöriveineen tarvittaessa",
          "critical_constraints": "Row [target][expression][-] määritelty, evaluointi deferred",
          "acceptance_observation": "Rivit pysyvät rakenteena",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-013",
          "name": "Action-node profiili",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Node palette",
          "behavior_or_output": "Näytä Action",
          "critical_constraints": "MockAction ei erillinen execution node",
          "acceptance_observation": "Profiilin editointi ei suorita komentoa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-014",
          "name": "General-annotaatio",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "General Node",
          "behavior_or_output": "Näytä kommentti/annotaatio",
          "critical_constraints": "Ei managed flow/state_bind Linkiä",
          "acceptance_observation": "General toimii irrallisena tekstinä",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-015",
          "name": "General text visibility",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "General node Settings",
          "behavior_or_output": "Toggle tekstin jatkuva näkyvyys",
          "critical_constraints": "Ei käytetä sanojen semanttista arvailua",
          "acceptance_observation": "Teksti näkyy pysyvästi",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-016",
          "name": "Start-visual profile",
          "scope": "historical_optional_not_p0",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Flowchart aloitussolmu",
          "behavior_or_output": "Mahdollinen erillinen visuaalinen profiili",
          "critical_constraints": "Start on Inputin execution-semanttinen tapaus, ei uusi semantiikka",
          "acceptance_observation": "Ulkoasu ei lisää uutta solmun toimintaa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "historical_optional_not_p0",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-017",
          "name": "Output-visual note",
          "scope": "historical_reference_only",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Muokkaa outputin ulkoasua",
          "behavior_or_output": "Näytä historiallista dataa lukukelpoisesti",
          "critical_constraints": "Output erillisenä execution primitive -käsitteenä hylätty",
          "acceptance_observation": "Ei generoida uutta mallityyppiä",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "historical_reference_only",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-018",
          "name": "Flow orthogonal Link rendering",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Flowchart Link",
          "behavior_or_output": "90 asteen reitit nuolimerkkeineen",
          "critical_constraints": "Ei lähellä olevien porttien backtrackia",
          "acceptance_observation": "Viiva pysyy selkeänä",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-019",
          "name": "Node free text annotation",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Inspector / note",
          "behavior_or_output": "Vapaamuotoinen dokumentointiteksti",
          "critical_constraints": "Ei semantic inferenceä tai execution vaikutusta",
          "acceptance_observation": "Teksti säilyy muuttamatta flow-semanttiikkaa",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-019"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FL_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FL-020",
          "name": "Flowchart 2D authoring",
          "scope": "in_scope",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "2D planar-projektion ele",
          "behavior_or_output": "Käytä yhteistä linkki/node-APIa",
          "critical_constraints": "3D/2D eivät saa erota semanttisilta tuloksiltaan",
          "acceptance_observation": "Samat propertyt ja Linkit tallentuvat",
          "functional_owner": "FlowchartLayoutAdapter + EditorCommands",
          "ui_location": "Flowchart projection + Node Inspector + universal anchors",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/node_flow_type"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/flow_execution_model/confirmed_node_primitives"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FL",
            "clause_id": "FL-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
