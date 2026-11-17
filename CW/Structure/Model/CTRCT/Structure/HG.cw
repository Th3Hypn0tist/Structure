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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Entity merge survivor choice",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "2+ Entityä valittu",
          "behavior_or_output": "Käyttäjä valitsee canonical survivorin",
          "critical_constraints": "Ei päätetä nimen/koordinaatin perusteella",
          "acceptance_observation": "Selkeä yksi selviytyvä ID",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Entity merge conflict reporting",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Merge preview",
          "behavior_or_output": "Näytä ristiriitaiset Propertyt ja Linkit",
          "critical_constraints": "Säilytä meaningful multiplicity ja required bindings",
          "acceptance_observation": "Merge ei nielaise eroavaisuuksia",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Entity merge rewrite references",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Hyväksy Merge",
          "behavior_or_output": "Päivitä kaikki kanoniset refit valittuun survivoriin",
          "critical_constraints": "Ei dangling refs",
          "acceptance_observation": "Viittaukset säilyvät",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Detach projection",
          "scope": "historical_reference_only",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Detach selected member",
          "behavior_or_output": "Luo uuden projektioinstanssin perien source/hierarchy/selected root/view/dimension/rotation; depth=1 ja offset",
          "critical_constraints": "Historiallinen päätös; yhteensopivuus uusimman 3D-only Tree kanssa",
          "acceptance_observation": "Uusi projektio on riippumaton",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Projected node drag — subtree scope (historical root behavior preserved)",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_relink_tie_last",
          "trigger_or_input": "Vedä projisoitua solmua; valitun solmun sijainti hierarkiassa määrää siirrettävän joukon",
          "behavior_or_output": "Sama hierarkkinen raahaus: valittu node ja johdetusti kaikki jälkeläiset liikkuvat näkyvästi. Pudotuksessa yhden CW-commitin kohteena ovat vain vedetyn noden omat esitystilakentät. Auto Align ON -node on raahauksen ajan vapaa ja asettuu pudotuksessa takaisin Auto Align -järjestykseen; myös eri parent-side on sallittu. Auto Align ON -tilassa kohdesivun sisarusjono reflowaa jo raahattaessa ja muodostaa pudotuskohdan mukaisen välin; tämä ei kirjoita muiden nodien local-position-arvoja. Esc palauttaa raahatun noden koko johdetun subtree-preview-geometrian alkuperäiseen tilaan.",
          "critical_constraints": "Ei jatkuvia CW-kirjoituksia; ei jälkeläisten local-position-muutoksia. Side/output_anchor ja sibling order muuttuvat vain, jos pudotus eksplisiittisesti muuttaa vedetyn noden sivua/järjestystä. Auto Align ei siirry OFF:ksi. Sama operaatio kuin LY-001 eikä koske nykyisen 3D CW NodeTypen Auto Alignia. Ei noden tai jälkeläisten CW-muutoksia. Parent ei koskaan vaihdu node-dragilla, vaikka node pudotetaan toisen noden päälle; parentin muutos tapahtuu vain eksplisiittisellä hierarkiaa muuttavalla Link-operaatiolla. Parentin vaihdon Auto Align -ehdollinen nollaus/sijoittelu koskee vain eksplisiittistä Link-relink-toimintoa, ei node-dragia. Auto Align ON -noden parent-relinkissä lähin sivu valitaan noden senhetkisen visuaalisen sijainnin perusteella suhteessa uuteen parentiin ennen relative positionin nollaamista. Pelkkä Linkin kohdeankkuri ei määrää sivua. Auto Align ON -parent-relinkissä node sijoitetaan uuden parentin jo valitun lähimmän sivun sisarusjonon ENSIMMÄISEKSI tai VIIMEISEKSI sen mukaan, kumpaa jonon päätä noden lähtösijainti on lähempänä (käyttäjän päätös kysymykseen 20). Tämä parent-relinkin päätyvalinta ei korvaa node-dragin vapaata väliin sijoittamista. Täsmälleen tasan yhtä lähellä molempia päitä: sijoitetaan VIIMEISEKSI (käyttäjän päätös kysymykseen 21).",
          "acceptance_observation": "Nodeen rajattu liike noudattaa hierarkiaa: root = whole; väli-Node = subtree; lehti = single node.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Gizmo source projection offset",
          "scope": "in_scope",
          "specification_status": "historical_approved_and_some_superseded_implementation_specific",
          "trigger_or_input": "Valitse lähdeprojisoitu node ja manipulaattori",
          "behavior_or_output": "Muuta projection-only offset",
          "critical_constraints": "Vanhan mounted source -polun spesifi; CIC rajattu pois",
          "acceptance_observation": "CW säilyy",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
    }
  ]
}
