{
  "id": "#CTRCT:Structure:HG",
  "name": "Varhaiset täsmälliset editori- ja navigointieleet — Requirements contract",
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
          "#ABS:Structure:HG"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-001",
          "name": "Ctrl+node multi-select",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Ctrl+click node",
          "behavior_or_output": "Toggle node selection setissä",
          "critical_constraints": "Ei korvaa koko valintaa",
          "acceptance_observation": "Valittu on mukana tai pois",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-002",
          "name": "Ctrl+drag box selection",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Ctrl+drag tyhjästä",
          "behavior_or_output": "Toggle kaikki kehyksen nodet",
          "critical_constraints": "Ei automaattisesti korvaa vanhoja valintoja",
          "acceptance_observation": "Aiemmin valitut säilyvät niiden osalta joihin laatikko ei osu",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-003",
          "name": "Link tool disabled without selection",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Link-painike, nolla valittua",
          "behavior_or_output": "No-op tai disabled visual",
          "critical_constraints": "Ei vahingossa tyhjää Linkiä",
          "acceptance_observation": "Painike reagoi vain valituilla sourceilla",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-004",
          "name": "Link tool selected nodes as source working set",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Valitse useita nodeja",
          "behavior_or_output": "Luo lähdejoukko Link-operaatiolle",
          "critical_constraints": "Ei muuta näitä uusiksi canonical nodeiksi",
          "acceptance_observation": "Link-draft sisältää täsmälliset source-id:t",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-005",
          "name": "Link type ambiguity dialog",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Useita soveltuvia linkkityyppejä",
          "behavior_or_output": "Pyydä eksplisiittinen käyttäjävalinta",
          "critical_constraints": "Ei päättele tyyppiä ruudun sijainnista",
          "acceptance_observation": "Tarkka LinkType tallentuu",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-006",
          "name": "Required Link: zero compatible",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Link ilman yhteensopivaa required slotia",
          "behavior_or_output": "Tavallinen Link, ilman required_link_ref",
          "critical_constraints": "Ei keinotekoisia Required Linkejä",
          "acceptance_observation": "Tallennus ilman tarpeetonta bindingia",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-007",
          "name": "Required Link: one compatible",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Täsmälleen yksi soveltuva required slot",
          "behavior_or_output": "Mahdollinen automaattinen tarkka binding",
          "critical_constraints": "Aiemmin lukittu; ei validoida tässä erillisenä prosessina",
          "acceptance_observation": "Ref on konkreettinen ja yksikäsitteinen",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-008",
          "name": "Required Link: multiple compatible",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Useita soveltuvia required sloteja",
          "behavior_or_output": "Pyydä eksplisiittinen valinta ennen committia",
          "critical_constraints": "Ei ensimmäistä sattumanvaraisesti",
          "acceptance_observation": "Binding osuu oikeaan identiteettiin",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-009",
          "name": "Left-panel Links list",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Avaa Link-lista",
          "behavior_or_output": "Näytä kaikki soveltuvat Link Propertyt",
          "critical_constraints": "Tämä sijoittelu historiallisen UI:n päätös, nykyinen W08 voi siirtää inspector-kontekstiin",
          "acceptance_observation": "Link valittavissa listasta",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-010",
          "name": "Left-panel Links multi-select",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Link-listan valinta",
          "behavior_or_output": "Valitse useita Linkejä",
          "critical_constraints": "Canonical identity owner scoped",
          "acceptance_observation": "Batch toimii",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-011",
          "name": "Left-panel Links delete selected",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Valitut Linkit + Delete",
          "behavior_or_output": "Poista valitut Linkit",
          "critical_constraints": "Ei renderiviivan poistoa",
          "acceptance_observation": "Lista ja scene synkronoitu",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-012",
          "name": "Left-panel Events list",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Avaa Event-lista",
          "behavior_or_output": "Näytä eksplisiittiset Event Propertyt",
          "critical_constraints": "Ei kaikkia Functioneita Eventeiksi",
          "acceptance_observation": "Event valittavissa",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-013",
          "name": "Left-panel Events delete",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Valitse Event + Delete",
          "behavior_or_output": "Poista oikea Event Property",
          "critical_constraints": "Ei pelkän symbolin poistamista",
          "acceptance_observation": "Event katoaa oikeasta Entitystä",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-014",
          "name": "Entity create name minimum",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Luo Entity",
          "behavior_or_output": "Alkuun riittää nimi, ellei nykyinen sopimus vaadi muuta",
          "critical_constraints": "entity_type_ref voi alkuvaiheessa olla null",
          "acceptance_observation": "Luonti ei pakota arvattua semanttista tyyppiä",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "SOURCE_GROUNDED_CURRENT_RELEASE_RECONCILIATION",
            "date": "2026-11-20",
            "topic": "NAME_ONLY_DRAFT_VS_COMMITTED_NODETYPE",
            "evidence": [
              "HG-014 historical constraint: entity_type_ref may initially be null",
              "Package Format/CCF.json contract_shape.entities.item_required includes entity_type_ref",
              "Package Format/CW.json registry resolves NodeTypes from Format/NodeTypes",
              "CW package linter requires committed Entity entity_type_ref to resolve a registered NodeType"
            ],
            "rule": "Name-only creation can begin in a transient uncommitted editor draft with entity_type_ref=null. Before a canonical CW Entity commit, select an explicit valid entity_type_ref registered in the selected package. Do not invent a default NodeType or persist an unresolved Entity as a valid committed shard.",
            "scope_boundary": "This reconciles HG-014 with the existing canonical package requirement without changing the historical requirement wording. A draft is not a canonical Entity and does not receive a CW revision until accepted.",
            "implementation_evidence_pending": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-015",
          "name": "Entity Merge — käyttäjän valitsema kanoninen survivor",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Merge-esikatselussa on vähintään kaksi valittua Entityä",
          "behavior_or_output": "Pyydä käyttäjää osoittamaan valituista kanonisista Entityistä täsmälleen yksi selviytyvä Entity-identiteetti, johon hyväksytty yhdistäminen kohdistetaan.",
          "critical_constraints": "Survivoria ei valita automaattisesti nimen, scene-koordinaatin, visuaalisen root-roolin tai viimeksi klikattuna olon perusteella. Survivor on kanoninen Entity, ei projektion occurrence tai ==-yhdistelmäesityksen read-only-id.",
          "acceptance_observation": "A+B-esikatselu ei hyväksy Mergeä ennen kuin käyttäjä valitsee A:n tai B:n survivoriksi; valinta näkyy käyttäjälle täsmällisenä kanonisena Entity-ID:nä.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-015"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "HG-015, EN-010/011, BA-007/008.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-016",
          "name": "Entity Merge — Property-, Link- ja Event-konfliktien näkyvyys",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Entity Mergen preflight paljastaa erillisiä tai ristiriitaisia kanonisia Propertyjä, Linkkejä tai Eventtejä",
          "behavior_or_output": "Näytä käyttäjälle semanttiset erot, samalle ownerille päätyvien Property-id:iden törmäykset, Linkin endpoint-/declarer-roolit, Eventien kohteet ja mahdolliset required-link-sidonnat niin, että käyttäjä voi ratkaista aidot ristiriidat ennen hyväksyntää.",
          "critical_constraints": "Täsmälleen identtinen Link/Event ei automaattisesti ole konflikti; eroava Link/Event ei saa kadota hiljaa. Pelkkä sama paikallinen Property.id eri alkuperäisillä ownereilla ei ennen Mergeä ole identiteettien yhtäsuuruus. Preflight ei itsessään muuta yhtään kanonista Propertyä.",
          "acceptance_observation": "Kahden Entityn saman nimiset mutta semanttisesti eri Eventit näkyvät ristiriitana; täsmälleen identtiset voidaan tunnistaa identtisiksi ilman perusteetonta konfliktia. Owner-id -törmäykset erotetaan sisällöllisestä yhtäläisyydestä.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-016"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "HG-016, EN-010, BA-007, PP-004/005, LK-011, CCF property-address rule.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-017",
          "name": "Entity Merge — kanonisten Entity- ja Property-viitteiden uudelleenosoitus",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Hyväksytty Entity Merge sisältää eksplisiittisen survivor-valinnan ja ratkaistut muutokset",
          "behavior_or_output": "Kohdista yhdistettyjen Entityjen kaikki niihin viittaavat kanoniset Entity-referenssit selviytyvään Entity-ID:hen sekä niille omistettuihin Propertyihin viittaavat osoitteet hyväksyttyihin (entity_ref, property_ref) -pareihin yhtenä kanonisena operaationa.",
          "critical_constraints": "Viitteiden uudelleenkohdistus ei saa jättää roikkuvia endpointteja, viitata sattumalta toisen Entityn samannimiseen Propertyyn tai hiljaisesti vaihtaa Linkin omistajaa/deklaroijaa. Jos tarvittava kohde ei ole yksiselitteinen tai hyväksytty, Merge ei kirjoita CW:tä. Ei model-wide Property.id -hakua.",
          "acceptance_observation": "B:hen ja B:n Propertyyn osoittavat Linkit/viitteet kohdistuvat hyväksytyn Mergen jälkeen täsmällisesti A-survivoriin ja oikeaan A:n Propertyyn. Mikään endpoint ei jää B:hen; epäselvä viite estää Mergen ilman osittaista muutosta.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-017"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "HG-017, EN-011, LK-007/008/011, CCF property_address_model/DR reference_resolution.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-018",
          "name": "Hierarkiaketjun irrotus Linkin kautta ilman rinnakkaisprojektiota",
          "scope": "historical_reference_only",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Käyttäjä poistaa tai muuttaa eksplisiittistä parent-hierarkia-Linkkiä siten, että olemassa oleva ketju jää parentittomaksi",
          "behavior_or_output": "Irrotetun ketjun ylimmästä olemassa olevasta Nodesta tulee saman scenen uusi projektiojuuri, ja se lisätään projektiolistaan. Kaikki ketjun Entityt ja niiden authored Transformit pysyvät samoina; muita linkkisuhteita ei päätellä geometriasta.",
          "critical_constraints": "Aiempi Detach projection -toiminto, joka monisti saman hierarkiaketjun uudeksi näyttöinstanssiksi, on Q50:n perusteella superseded. Irrotus tehdään kanonisen hierarkia-Linkin eksplisiittisenä muutoksena, ei vain visualisointikopiona. Yksi projektio per parentiton hierarkiaketju; ei Entity- tai Scene-kopioita. Irrottaminen ei muuta kanonisia ID:itä #-alkuisiksi.",
          "acceptance_observation": "Poista B:n parent-hierarkia-Link: B:n näkyvä ketju pysyy paikallaan ja B ilmestyy uutena projektiolistamerkintänä. Uusi parent-Link samaan ketjuun poistaa sen erillisen projektioroolin. Saman ketjun rinnakkaista projektiota ei synny.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "historical_superseded",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-018"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "HG-018 historical clause superseded by PR-001/005, Q47–Q52",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-019",
          "name": "Hierarkkinen Node Drag – subtree-esikatselu ja yksi CW-commit",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_relink_tie_last",
          "trigger_or_input": "Vedä kanonisen Entityn Node-occurrencea tai keskeytä drag Escillä",
          "behavior_or_output": "Näytössä raahattu node ja kaikki sen johdetut jälkeläiset liikkuvat yhdessä: root siirtää koko ketjun, välinode subtreeen ja lehti vain itseään. Drop tekee yhden CW-commitin vain vedetyn noden parent-relative Transformille sekä Auto Align ON -tapauksessa sen eksplisiittisesti muutetuille side/order-arvoille. Auto Align ON säilyy ON-tilassa; insertion-preview väistättää sisaruksia vain esityksellisesti. Esc palauttaa koko previewn.",
          "critical_constraints": "Ei CW-kirjoituksia dragin välipisteistä eikä muiden Entityjen/jälkeläisten local Transformien massamuutoksia. Esc ei tuota CW-revisiota eikä Undo-askelta. Parentin muutos tapahtuu vain eksplisiittisellä hierarkia-Linkillä, ei node-dragilla eikä pudotuksella toisen noden päälle. 3D CW NodeTypellä ei ole Auto Align -toimintoa. Parent-relinkin Auto Align -päätökset kuuluvat LK-013/014:ään, eivät tähän gestureen.",
          "acceptance_observation": "Root drag liikuttaa näkyvää ketjua, välinoden drag subtreeen, lehden drag vain lehteä. Drop päivittää vain raahatun Entityn authored kentät yhdellä CW-revisiolla, jälkeläisten local Transformit säilyvät. Esc ei muuta CW:tä tai Undo-historiaa.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "locked_behavior_location_shared_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_node_drag_single_commit_relative_position",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 13 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_auto_align_drag_live_sibling_insertion",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 15 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_drag_escape_cancel",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 16 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_parent_changes_only_via_links",
              "original_source_label": "Käyttäjän päätös kysymykseen 17, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_parent_autoalign_conditional",
              "original_source_label": "Käyttäjän täsmennys kysymykseen 18, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_nearest_side_from_relative_location",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 19, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_by_proximity",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 20, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_tie_last",
              "original_source_label": "Käyttäjän päätös kysymykseen 21, 15.11.2026"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Historiallinen 4.9 toteamus korjattu 15.11. vahvistetulla rajausmallilla; tämä ja LY-001 kuvaavat saman mekanismin eri lähdehistorian, eivät kahta toteutusta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "LY-001/002/006, RS-012, Q13/Q16/Q20/Q21",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-020",
          "name": "Keyboard left/right siblings",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Nuolinäppäimet",
          "behavior_or_output": "Liiku saman contextin sisaruksissa",
          "critical_constraints": "Historiallinen avainkartta",
          "acceptance_observation": "Järjestys vastaa hierarkiaa",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_021",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-021",
          "name": "Keyboard Up deeper / Down parent",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Nuolinäppäimet",
          "behavior_or_output": "Up lapsi, Down parent",
          "critical_constraints": "Ei päätellä canonica parentagea tilanteen maantieteestä",
          "acceptance_observation": "Navigointi vastaa valittua working topologyä",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-021"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "SOURCE_GROUNDED_CURRENT_RELEASE_RECONCILIATION",
            "date": "2026-11-20",
            "topic": "PHYSICAL_KEY_BINDING_VS_ABSTRACT_ACTION_NAMES",
            "authority": "HG-021 is the only explicit in-scope physical Up/Down key mapping; NV-009 and NV-010 name abstract hierarchy traversal operations, not physical key bindings.",
            "physical_key_to_action": {
              "ArrowUp": "NV-010 (Child/down abstract traversal)",
              "ArrowDown": "NV-009 (Parent/up abstract traversal)"
            },
            "context": "Apply only when the canvas navigation context is active; NV-015 preserves editing-field arrow keys. Route selection follows NV-013; no canonical CW mutation.",
            "not_claimed": [
              "No claim that historical implementation code is authoritative",
              "No change to the wording or source references of HG-021/NV-009/NV-010",
              "No geometric inference of the parent/child relation"
            ],
            "implementation_evidence_pending": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_022",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-022",
          "name": "ProjectionSpace-esityksen Gizmo-offset",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Käyttäjä muuttaa yksittäisen projektioesityksen offsetia Gizmo-ohjaimella",
          "behavior_or_output": "Päivitä käyttäjän ProjectionSpaceen kuuluvaa esityskohtaista offsetia. Näkymän geometria muuttuu, mutta CW:n kanoniset Entity-, Link- ja authored Node Transform -tiedot pysyvät ennallaan.",
          "critical_constraints": "Gizmo on esitystilatoiminto vain silloin, kun se kohdistuu eksplisiittisesti projektio-offsetiin; kanonisen noden drag on eri operaatio. Historiallista mounted source -tallennuspolkua ei käytetä nykyisen ProjectionSpace-omistajuuden perusteena. CIC ei kuulu Structureen.",
          "acceptance_observation": "Muuta projektioesityksen Gizmo-offsetia: kyseinen näkymä siirtyy ilman CW-revisiota, muiden hierarkiaketjujen projektiot ja kanoninen CW-sisältö pysyvät ennallaan.",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-022"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "FI-009, PR-013/016, RS-014, 17.11 ProjectionSpace correction",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_023",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-023",
          "name": "Gizmo hit-test priority",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Osoita akselia",
          "behavior_or_output": "Valitse gizmo ennen nodea",
          "critical_constraints": "Muuten akselivalinta ei aloita raahausta",
          "acceptance_observation": "Manipulaattoria voi käyttää",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-023"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_HG_024",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "HG-024",
          "name": "Wheel zoom speed setting",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Settings/Wheel Zoom",
          "behavior_or_output": "Käyttäjän säädettävä nopeus",
          "critical_constraints": "2026-09-03 default 0.015 oli historiallinen; 11-15 wheel algoritmia muutettu",
          "acceptance_observation": "Säädin vaikuttaa todelliseen zoomiin",
          "functional_owner": "InteractionController + SelectionCommands + EntityCommands",
          "ui_location": "Scene, vasemman laidan Link/Event-listat, Settings ja projektiokontrollit",
          "ui_location_status": "historical_approved_with_current_conflict_flags",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/interaction_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/projection_ui"
            },
            {
              "source": "Structure_handover_2026-09-03(2).json",
              "json_pointer": "/camera_and_selection"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:HG",
            "clause_id": "HG-024"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SE_012_TO_HG_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SE",
          "property_ref": "REQ_SE_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_001"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SE_012_TO_HG_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SE",
          "property_ref": "REQ_SE_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SE_012_TO_HG_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SE",
          "property_ref": "REQ_SE_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_004_TO_HG_005",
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
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_004_TO_HG_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_HG_010_TO_HG_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_HG_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_HG_012_TO_HG_013",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_HG_015_TO_HG_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_015"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_017"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_HG_016_TO_HG_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_016"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_017"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LY_001_TO_HG_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_019"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_019_TO_HG_022",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_019"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_022"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_015_TO_HG_020",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_015"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_020"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_015_TO_HG_021",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_015"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_021"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_011_TO_HG_020",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_020"
        },
        "properties": {}
      }
    }
  ]
}
