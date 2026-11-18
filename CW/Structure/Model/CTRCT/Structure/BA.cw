{
  "id": "#CTRCT:Structure:BA",
  "name": "Monivalinta ja erätoiminnot — Requirements contract",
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
          "#ABS:Structure:BA"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-001",
          "name": "Multi-select modifier",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Shift/Ctrl + click",
          "behavior_or_output": "Päivitä valittujen canonical viitteiden joukko",
          "critical_constraints": "Esiintymät eivät tee duplicaatteja",
          "acceptance_observation": "Useita yksilöllisiä kohteita valittuna",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-002",
          "name": "Box selection",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Vedä valintakehys",
          "behavior_or_output": "Valitse alueen näkyvät kohteet",
          "critical_constraints": "2D/3D geometriat oma hit-test, yhteinen selection",
          "acceptance_observation": "Oikeat ID:t valitaan",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-003",
          "name": "Valintajoukon Delete ja projektiojuuren vahvistusraja",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q48",
          "trigger_or_input": "Usean kanonisen Entityn valinta ja Delete; aktiivisen tarkastelujuuren mukanaolo valinnassa",
          "behavior_or_output": "Poista kaikki valitut kanoniset Entityt sekä niiden incident Linkien unioni yhtenä CW-muutoksena. Jos valintajoukkoon kuuluu aktiivisen projektion tarkastelujuuri, pyydä ennen kanonista poistoa vahvistus. Muutoin tavallinen monivalinnan Delete suoritetaan ilman erillistä vahvistusta.",
          "critical_constraints": "Yhden aktiivisen tarkastelujuuren Delete käsitellään PR-002:n projection-only-poistona, ei tämän monivalinnan kanonisena poistona. Valitsemattomat jälkeläiset säilyvät; parentittomat ketjut saavat yhden projektiojuuren samaan sceneen. Ei useita CW-committeja, tuplana poistettuja Linkkejä, uusiin sijainteihin projisoituja näkyviä ketjuja tai samaa ketjua esittäviä rinnakkaisprojektioita.",
          "acceptance_observation": "Kaksi muuta Entityä → yksi atominen CW-poisto ilman root-vahvistusta. Root + muu Entity → Confirm poistaa koko valintajoukon ja incident Linkit yhdessä revisiossa; Cancel ei muuta mitään. Irtoketjut jäävät paikoilleen ja löytyvät projektiolistasta; yksi Undo palauttaa kokonaisuuden.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-003"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "BA-003, EN-007/008, PR-001/002, RS-004/008, Q46–Q52",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-004",
          "name": "Batch Link creation",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Multi-link valinta",
          "behavior_or_output": "Luo useita Link Propertyjä",
          "critical_constraints": "Atominen hyväksyntä",
          "acceptance_observation": "Ei puolivalmista settiä",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-005",
          "name": "Batch Dependency replacement",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Valitut lähteet + uusi dependency",
          "behavior_or_output": "Korvaa sovitut riippuvuudet",
          "critical_constraints": "Canonical direction säilyy",
          "acceptance_observation": "Kaikki valitut kohteet saavat uuden suhteen",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-006",
          "name": "Batch Property update",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Valitse useita Entityjä/Propertyjä",
          "behavior_or_output": "Päivitä kenttiä täsmällisin ownerein",
          "critical_constraints": "Ei globaalin property_refin moniosumaa",
          "acceptance_observation": "Muutokset näkyvät oikein",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-007",
          "name": "Merge selection preflight",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Valitse 2+ kohdetta",
          "behavior_or_output": "Valmistele union/konfliktilista",
          "critical_constraints": "Sama Link Event -kaksoiskappale ei automaattisesti konflikti",
          "acceptance_observation": "Käyttäjä näkee erot",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-008",
          "name": "Collapse Selected",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Valittu joukko + ==",
          "behavior_or_output": "Valittujen identtisten occurrence-esitysten ==-yhdistäminen vain näkymässä.",
          "critical_constraints": "Read-only ==-yhdistelmään ei voi kohdistaa muokkauksia. Yhdistäminen ei muuta CW-identiteettiä eikä luo rinnakkaista projektioinstanssia.",
          "acceptance_observation": "Yhdistäminen ei tuota CW-diffiä, ja ==-kohteeseen kohdistuva muokkaus estetään.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-009",
          "name": "Delete selected Links",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Multi-select Linkit",
          "behavior_or_output": "Poista täsmälliset canonical Link Propertyt",
          "critical_constraints": "Ei aggregate edge -oikopolku",
          "acceptance_observation": "Kaikki tarkoitetut poistuvat",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-010",
          "name": "Selection persistence policy",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Reload/snapshot",
          "behavior_or_output": "Valinta sovitetaan tai tyhjennetään",
          "critical_constraints": "Selection ei ole kanoninen CW data",
          "acceptance_observation": "Ei stale selectionia",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
