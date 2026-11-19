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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "Flow-nodejen eksplisiittiset visuaaliset profiilit",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Flowchart-projektiossa käsitellään kanonisen kohteen eksplisiittistä node_flow_type-profiilia",
          "behavior_or_output": "Valitse Flowchart-geometria ja näkyvät portit vain eksplisiittisesti tallennetun profiilin tai sitä koskevan tunnetun esityssäännön perusteella; tue tuntematonta profiilia geneerisellä tai diagnostisella esityksellä.",
          "critical_constraints": "Geometria, node label tai kuvion muoto ei määrää NodeTypeä, LinkTypeä tai suoritustoimintoa. Profiili on esityssemantiikan valinta eikä itsenäinen FILE-Entity. Käytettävän profiloidun mallin ulkopuolisia uusia NodeTypejä ei luoda.",
          "acceptance_observation": "Kaksi eri profiloitua Entityä voidaan renderöidä eri Flow-geometrioina samoilla kanonisilla Entity-ID:illä; tuntematonta profiilia ei hiljaisesti uudelleentypitetä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "Flowchartin Link on kanoninen Link Property",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Käyttäjä yhdistää Flowchart-nodet tai muuttaa niiden viivageometriaa",
          "behavior_or_output": "Käytä soveltuvan eksplisiittisen LinkType/Ruleset-mallin owner-scoped Link Propertyä. Johda Flowchartin viiva/nuoli/porttigeometria kyseisestä Linkistä ja sen esityskiinnityksistä.",
          "critical_constraints": "Flowchart ei saa omia rinnakkaista Link-tallenninta, päätellä semanttista suuntaa portin sijainnista eikä luoda Link Propertyn kopiota projektion perusteella. 2D ja 3D käyttävät samoja kanonisia kirjoitusrajapintoja.",
          "acceptance_observation": "Flowchartissa luotu hyväksytty Link löytyy oikean ownerin Entity.properties[]-joukosta ja näkyy toisessa soveltuvassa projektiossa samana Link-identiteettinä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "StateBindin VALUE on ei-kanoninen esityskohde",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Flowchartin StateBind-tyyppinen Link piirretään tai kohdistetaan Schema/VALUE-ankkuriin",
          "behavior_or_output": "Näytä StateBind eksplisiittisen soveltuvan Link Type -säännön mukaan; VALUE voi olla erillinen visuaalinen hit-target, mutta kanoninen endpoint ratkaistaan oikeaan omistavan Entityn Propertyyn.",
          "critical_constraints": "VALUE-esityskohteesta ei muodosteta uutta Entityä tai Propertyä; StateBind ei ole geneerinen tavallinen Flow-Link, jos sen Ruleset asettaa erilliset ehdot. Esitys-ankkurin muutos ei ole endpointin semanttinen rewire.",
          "acceptance_observation": "VALUE-ankkuri valitaan visuaalisesti, mutta CW:n Link Property endpointit kohdistuvat eksplisiittisiin Entity-/Property-osoitteisiin eikä synny VALUE-Propertyä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "Decision-predikaatin metadata ilman suoritusta",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Inspectorissa muutetaan eksplisiittisesti määriteltyä Decision-profiilin predikaattikenttää",
          "behavior_or_output": "Näytä ja muokkaa vain olemassa olevan kanonisen profiloidun datan sallimaa predikaattimetadataa samalla yleisellä Property-editointipolulla.",
          "critical_constraints": "Predicate-tietoa ei päätellä vapaasta tekstistä, visuaalisista haaranimistä tai node-koordinaateista. Structure ei suorita Decisionia tai käsittele runtime-tilaa; hyväksytty muokkaus noudattaa Property Ruleset-, owner- ja revisioesiehtoja.",
          "acceptance_observation": "Hyväksytty metadata muuttuu täsmällisessä Propertyssä; Flow-viivan/haarageometrian muutos ei kirjoita predikaattia, eikä suoritusta käynnistetä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "historical_optional_not_p0",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": true
          }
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
          "name": "Historiallinen Output-esitys ilman uutta execution-primitiveä",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Vanhan Flowchart-aineiston Output-niminen profiili tai annotaatio näytetään",
          "behavior_or_output": "Säilytä historiallisen Output-profiilin tai vastaavan datan luettava visuaalinen esitys ilman uuden Output-execution-primitiven, Entity NodeTypen tai suorituspolun luontia.",
          "critical_constraints": "Historiallista Output-sanaa ei käytetä implisiittisenä suoritustyyppinä eikä sitä normalisoida kanoniseen uuteen NodeTypeen; alkuperäinen data säilyy. Uuden AIGMos-runner-/Flow-suoritusmoottorin rakentaminen ei kuulu Structureen.",
          "acceptance_observation": "Vanha Output-annotaatio on nähtävissä eikä CW:hen synny uutta Output-execution-semanttista tyyppiä tai muutettua Link Propertyä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "historical_reference_only",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": true
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "scope": "deferred",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "Flowchart 2D käyttää yhteistä kanonista authoring-polkuа",
          "scope": "deferred",
          "specification_status": "partial_locked_visual_and_deferred_execution",
          "trigger_or_input": "Käyttäjä luo tai muokkaa Entityä, Propertyä tai Linkkiä Flowchartin 2D-esityksessä",
          "behavior_or_output": "Normalisoi editointiele samaan kanoniseen Entity-/owner-scoped Property-/Link-operaatioon, jota 3D-esitys käyttää; erillinen 2D adapteri vastaa vain hit-test- ja reititysgeometriasta.",
          "critical_constraints": "Ei erillistä 2D-flowchart-canonical storea eikä rendereristä suoraan tehtyjä CW-kirjoituksia. StructureTree pysyy 3D-only, vaikka Flowchart käyttää 2D:tä. Hyväksytty muutos kirjoitetaan yhteen aktiiviseen CW-lähteeseen.",
          "acceptance_observation": "Tee sama Link-operaatio 2D Flowchartissa ja soveltuvassa 3D-näkymässä: syntyy vastaava kanoninen Link Property sekä identtiset owner-/endpoint-säännöt; eroa on vain geometrisessa esityksessä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_FLOW_PRESENTATION_ONLY_RECONCILIATION",
            "basis": "FL-002/003/004/009/017/020; TO-001/014; ST-005; BD-011",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_011_TO_FL_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LK",
          "property_ref": "REQ_LK_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_006_TO_FL_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FL_002_TO_FL_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FL_002_TO_FL_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FL_006_TO_FL_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FL_006_TO_FL_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_005_TO_FL_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_005"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_004_TO_FL_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LK",
          "property_ref": "REQ_LK_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PP_003_TO_FL_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PP",
          "property_ref": "REQ_PP_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_011_TO_FL_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_012_TO_FL_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_018"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_013_TO_FL_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_018"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FL_003_TO_FL_020",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FL",
          "property_ref": "REQ_FL_020"
        },
        "properties": {}
      }
    }
  ]
}
