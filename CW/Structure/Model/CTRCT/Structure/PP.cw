{
  "id": "#CTRCT:Structure:PP",
  "name": "Property, Event, Function ja rakenteen sisältö — Requirements contract",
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
          "#ABS:Structure:PP"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-001",
          "name": "Näytä Entityn Propertyt",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Entity Inspector",
          "behavior_or_output": "Listaa Entityn omistamat Propertyt",
          "critical_constraints": "Function/Event/Link pysyvät Propertyinä",
          "acceptance_observation": "Ei synteettisiä kanonisia lapsi-Entityjä",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-002",
          "name": "Luo Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspector / Add property",
          "behavior_or_output": "Luo Propertyn valitulle Entitylle",
          "critical_constraints": "Owner-scoped ID",
          "acceptance_observation": "Toinen Entity voi käyttää samaa Property-nimeä",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-003",
          "name": "Muokkaa Propertyä",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspector / Edit",
          "behavior_or_output": "Päivitä sallittu Property-metadata",
          "critical_constraints": "Omistava Entity määrää ref-resolution",
          "acceptance_observation": "Muutos osuu oikeaan Propertyyn",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-004",
          "name": "Nimeä Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inline editor",
          "behavior_or_output": "Päivitä property name/id sovittujen reunaehtojen mukaan",
          "critical_constraints": "Link endpointit eivät saa muuttua vahingossa",
          "acceptance_observation": "Viitteet pysyvät oikein",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-005",
          "name": "Poista Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Property context / Delete",
          "behavior_or_output": "Poista ja käsittele viittaukset eksplisiittisesti",
          "critical_constraints": "Ei poisteta vain render-riviä",
          "acceptance_observation": "Ei roikkuvia viitteitä huomaamatta",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-006",
          "name": "Duplicate Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Property context",
          "behavior_or_output": "Uusi Property omaan owner-scoped identityyn",
          "critical_constraints": "Ei samaa property_refiä samalle ownerille",
          "acceptance_observation": "Molemmat yksilölliset",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-007",
          "name": "Batch Property edit",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Multi-select + Property action",
          "behavior_or_output": "Sama muutos valittuihin täsmällisiin omistajiin",
          "critical_constraints": "Ei globaalia Property.id-hakua",
          "acceptance_observation": "Kunkin omistajan muutos osoitettavissa",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-008",
          "name": "Property row -hit target",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Row click / link gesture",
          "behavior_or_output": "Osoita canonical Property",
          "critical_constraints": "Eri kuin Schema VALUE target",
          "acceptance_observation": "Link endpoint käyttää entity_ref + property_ref",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-009",
          "name": "Function/method visualisoitu Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Function näkyy Node-sisällä",
          "behavior_or_output": "Näytä per Entityn Property",
          "critical_constraints": "Function ei erillinen Node",
          "acceptance_observation": "Kohteen Inspector pysyy samalla FILE Entityllä",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-010",
          "name": "Event Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspector/Event-lista",
          "behavior_or_output": "Näytä erikseen ulkoisesti laukaistava Event Property",
          "critical_constraints": "Ei promotoida kaikkia Functioneita Eventeiksi",
          "acceptance_observation": "Vain eksplisiittiset Eventit näkyvät Event-listana",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-011",
          "name": "Event target",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Event Inspector",
          "behavior_or_output": "Näytä/editoi eksplisiittinen target, kun sopimus sallii",
          "critical_constraints": "Eventillä on kohde; ei inferred targettia",
          "acceptance_observation": "Tallennettu Event viittaa oikeaan kohteeseen",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-012",
          "name": "Event/Effect esitys",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Näytä tapahtumakausaliteetti",
          "behavior_or_output": "Visualisoi eksplisiittiset kausaali-linkit",
          "critical_constraints": "Älä korvaa monivaiheista Event→Effect-rakennetta suoralla viivalla",
          "acceptance_observation": "Näkymä vastaa olemassa olevaa mallia",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-013",
          "name": "Event delete",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Event context / Delete",
          "behavior_or_output": "Poista omistavan Entityn Event Property",
          "critical_constraints": "Ei poista samaa nimeä eri ownerilta",
          "acceptance_observation": "Näkymä päivittyy",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-014",
          "name": "Property details semantic zoomissa",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Zoomaa tai laajenna Entity",
          "behavior_or_output": "Näytä Propertyt yksityiskohtaisemmalla tasolla",
          "critical_constraints": "Ei uusia kanonisia kohteita",
          "acceptance_observation": "Link voidaan ankkuroida rowhin",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-015",
          "name": "Ruleset/Logic kontekstin näkyvyys",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspector nykyiselle Propertylle",
          "behavior_or_output": "Näytä olemassa olevan mallin relevantti konteksti",
          "critical_constraints": "Ei tähän scopeen uutta validointiputkea",
          "acceptance_observation": "Käyttäjä näkee käytettävissä olevat kentät",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PP_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PP-016",
          "name": "Ownerin vaihto vain eksplisiittisesti",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Muokkaa ownershipia, jos sallittu",
          "behavior_or_output": "Korvaa tai päivitä määritelty owner",
          "critical_constraints": "Ei implisiittistä multiple-owner muodostumista",
          "acceptance_observation": "Lopputilassa oikea eksplisiittinen owner",
          "functional_owner": "EditorCommands + PropertyTargetResolver",
          "ui_location": "Entity Inspector / Property section + row-context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics/property_semantics"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PP",
            "clause_id": "PP-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
