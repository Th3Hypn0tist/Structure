{
  "id": "#CTRCT:Structure:EV",
  "name": "Event-, Property- ja 3D-kortin visuaaliset yksityiskohdat — Requirements contract",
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
          "#ABS:Structure:EV"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-001",
          "name": "Entityn keskusrunko",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Näytä Entity 3D-korttina",
          "behavior_or_output": "Entity body keskellä, ympärillä sivupinnat",
          "critical_constraints": "Renderöintivalinta ei luo uusia canonical nodeja",
          "acceptance_observation": "Kortin keskus edustaa alkuperäistä Entityä",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-002",
          "name": "Eventien vasen sarake",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Laajenna Entityn tiedot",
          "behavior_or_output": "Event-Propertyt vasemmassa pystysarakkeessa",
          "critical_constraints": "Ei siirrä Event-omistajuutta",
          "acceptance_observation": "Eventit ovat alkuperäisen Entityn Propertyitä",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-003",
          "name": "Propertyjen oikea sarake",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Laajenna Entityn tiedot",
          "behavior_or_output": "Muut Propertyt oikeassa pystysarakkeessa",
          "critical_constraints": "Eri kuin Schema VALUE",
          "acceptance_observation": "Property-rivit osuvat owneriin",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-004",
          "name": "Output socket -rivi ylhäällä",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Näytä Entityn socketit",
          "behavior_or_output": "Outgoing sockets ylimmässä rivissä",
          "critical_constraints": "Soketin paikka ei itsessään määrää Link-suuntaa",
          "acceptance_observation": "Oikeat kantaiset endpointit",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-005",
          "name": "Input socket -rivi alhaalla",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Näytä Entityn socketit",
          "behavior_or_output": "Incoming sockets alimmassa rivissä",
          "critical_constraints": "Soketti vain visual endpoint",
          "acceptance_observation": "Sisääntulot näkyvät",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-006",
          "name": "Yhteinen Event IN",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Event socket piirretään",
          "behavior_or_output": "Yksi shared Event IN -pinta sovittuun suuntaan",
          "critical_constraints": "Visual only, ei uusi Event",
          "acceptance_observation": "Erikoissoketti toimii",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-007",
          "name": "Yhteinen Event OUT",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Event socket piirretään",
          "behavior_or_output": "Yksi shared Event OUT -pinta sovittuun suuntaan",
          "critical_constraints": "Visual only, ei uusi Event",
          "acceptance_observation": "Kohdistus toimii",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-008",
          "name": "Event socket ensimmäisenä",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Socket-rivin renderöinti",
          "behavior_or_output": "Event ensin kun olemassa",
          "critical_constraints": "Ei tyypin uudelleenluontia",
          "acceptance_observation": "Eventin paikka vastaa aiempaa visual contractia",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-009",
          "name": "Event socket hieman suurempi",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Socket-rivin renderöinti",
          "behavior_or_output": "Event-soketti hieman suurempi",
          "critical_constraints": "Ei semantic priorityä koosta",
          "acceptance_observation": "Visual erottuvuus",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-010",
          "name": "3D kortin same-instance collapse",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Toggle kortin sisällön näkyvyyttä",
          "behavior_or_output": "Sama instance kompakti/laajennettu",
          "critical_constraints": "Ei poista alatasoja eikä vaihda syvyyttä",
          "acceptance_observation": "Collapse säilyttää identityn",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-011",
          "name": "Collapsed label piilossa",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Collapse",
          "behavior_or_output": "Piilota label ja pienennä width/height",
          "critical_constraints": "Depth ei muutu",
          "acceptance_observation": "Kompakti kortti",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-012",
          "name": "Expanded label näkyvissä",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Expand",
          "behavior_or_output": "Näytä label ja laajenna width/height",
          "critical_constraints": "Sama instance",
          "acceptance_observation": "Kortin geometry palautuu",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-013",
          "name": "Entity name billboard",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Kamera liikkuu",
          "behavior_or_output": "Entityn nimi suuntautuu kameraan",
          "critical_constraints": "Tekstisuunta ei vaikuta linkkien semantiikkaan",
          "acceptance_observation": "Nimi luettava orbitissa",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-014",
          "name": "Property/Event text object-plane",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Kamera liikkuu",
          "behavior_or_output": "Property/Event teksti jää objektin pintaan",
          "critical_constraints": "Ei billboard kaikkialle",
          "acceptance_observation": "Kortin sisällön asemointi säilyy",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-015",
          "name": "Unresolved-kohteen huomioväri",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Näytä unresolved-evidenssi, jos lähdedokumentti sitä sisältää",
          "behavior_or_output": "Kirkas oranssi aiemman visual contractin mukaan",
          "critical_constraints": "Uutta readiness validointiprosessia ei rakenneta",
          "acceptance_observation": "Tuntemattomuus näkyy eikä muutu automaattiseksi invalidiksi",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-016",
          "name": "Unresolved-impaktin suunta",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Näytä olemassa oleva unresolved vaikutussuunta",
          "behavior_or_output": "Noudattaa vain eksplisiittistä määritettyä directionia",
          "critical_constraints": "Ei bidirection defaultia",
          "acceptance_observation": "Näkyvä korostus ei leviä molempiin suuntiin arvaamalla",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-017",
          "name": "Root sphere",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Projection root näkyy 3D:ssä",
          "behavior_or_output": "Pallogeometria vain rootille aiemmassa näkymäprofiilissa",
          "critical_constraints": "Ei kaikille Nodeille palloa",
          "acceptance_observation": "Muoto vastaa aiempaa contractia",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-018",
          "name": "Depth 1",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Aseta depth=1",
          "behavior_or_output": "Näytä root + yksi descendant generation",
          "critical_constraints": "Depth ei muuta canonical hierarkiaa",
          "acceptance_observation": "Rajaus vastaa yhden sukupolven tasoa",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EV_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EV-019",
          "name": "Function Propertyn taitto ilman suoritustoimintoa",
          "scope": "in_scope",
          "specification_status": "historical_visual_contract_preserve_subject_to_current_one_scene",
          "trigger_or_input": "Käyttäjä avaa tai sulkee Function Propertyn yksityiskohtia sisältävän visuaalisen esityksen",
          "behavior_or_output": "Näytä Function Property oletuksena tiivistettynä; käyttäjän eksplisiittinen esityksen avaaminen näyttää sen olemassa olevat kanoniset kentät ja viitteet. Esityksen taitto ei laukaise Eventiä, Functionia tai Effectiä.",
          "critical_constraints": "Function on omistavan Entityn Property, ei itsenäinen FILE/Node. Historian execution-touch-käyttäytyminen on myöhemmäksi jätetty eikä kuulu nykyiseen Structure-standalone authoring -rajaukseen. Hover ei avaa suoritusta; visuaalinen avaus ei tulkitse tai aja CW:n #LOGIC-ohjelmasemantiikkaa.",
          "acceptance_observation": "Functionin taitto/avaus muuttaa vain näkyviä yksityiskohtia. CW:n kanoninen sisältö säilyy, eikä Event-, Function- tai Effect-suoritusta käynnistetä.",
          "functional_owner": "ProjectionDetail + GeometryAdapters + UIContextRouter",
          "ui_location": "Valitun Entityn kortti, Property/Event-luettelot, socketit",
          "ui_location_status": "historical_approved_not_all_reconfirmed_after_one_scene",
          "source_references": [
            {
              "source": "Structure_handover_2026-08-31_CW-bootstrap-to-coding(2).json",
              "json_pointer": "/projection_contract_locked"
            },
            {
              "source": "Structure_handover_2026-09-04_1348(2).json",
              "json_pointer": "/visual_invariants_to_preserve"
            },
            {
              "source": "Structure_session_handover_2026-08-29_0836(2).json",
              "json_pointer": "/visual_contracts_to_preserve"
            },
            {
              "source": "Structure_CCF_CW_handover_2026-08-30(2).json",
              "json_pointer": "/projection_ui_locked_concepts_from_prior_work"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "deferred_execution_part_only",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EV",
            "clause_id": "EV-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_STRUCTURE_AUTHORING_ONLY",
            "review_basis": "EV-019 historical execution touch deferred; BD-011; PP-009/015",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_002_TO_EV_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_001"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_003_TO_EV_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_003_TO_EV_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_EV_010_TO_EV_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_EV_010_TO_EV_012",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_012"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_EV_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_017"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_011_TO_EV_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_018"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PP_009_TO_EV_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PP",
          "property_ref": "REQ_PP_009"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_019"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_011_TO_EV_019",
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
          "entity_ref": "#CTRCT:Structure:EV",
          "property_ref": "REQ_EV_019"
        },
        "properties": {}
      }
    }
  ]
}
