{
  "id": "#CTRCT:Structure:NF",
  "name": "Käytettävyys, suorituskyky ja hyväksyntä — Requirements contract",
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
          "#ABS:Structure:NF"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-001",
          "name": "Suuren CW:n avaaminen",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Avaa suuri dogfood paketti",
          "behavior_or_output": "Projektioiden luonti pysyy käytettävänä",
          "critical_constraints": "Ei 2D Tree all_entities -autolayoutia",
          "acceptance_observation": "1048 Entityn paketti käsiteltävä",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-002",
          "name": "Scene redraw tehokkuus",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Move/camera/selection",
          "behavior_or_output": "Päivitä tarvittava geometria",
          "critical_constraints": "Ei turhaa kaikkien projektioiden moninkertaista raskasta layoutia",
          "acceptance_observation": "Toistuvat interaktiot säilyvät vasteellisina",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-003",
          "name": "Fit ja far clip",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Fit suurella grafiikalla",
          "behavior_or_output": "Aseta kamera/clip riittävään laajuuteen",
          "critical_constraints": "Ei mallin katoamista",
          "acceptance_observation": "Kaikki näkyvät kohteet näkyvät",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-004",
          "name": "Wheel zoom nopeus",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Wheel useita tapahtumia",
          "behavior_or_output": "Käytä tarkoituksenmukaista delta-arvoa",
          "critical_constraints": "Ei sign(deltaY) 1.5 % kuten vanhassa bugissa",
          "acceptance_observation": "Zoom tapahtuu hallitusti",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-005",
          "name": "Flow close-port backtrack",
          "scope": "deferred",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Kohteet lähes päällekkäin",
          "behavior_or_output": "Orthogonal link ei edestakaisin sahaavaa 90° reittiä",
          "critical_constraints": "Ei kiinteitä stubbeja jotka kääntyvät takaisin",
          "acceptance_observation": "Reitti selkeä",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart-specific close-port orthogonal routing regression depends on deferred AN-012 and on the unpinned Flowchart Ruleset. Preserve the acceptance requirement for the next version.",
            "historic_scope_preserved": false
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-006",
          "name": "Revision-gated events",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Nopea valinta+editointi",
          "behavior_or_output": "Vanha event hylätään",
          "critical_constraints": "Ei stale writebackia",
          "acceptance_observation": "CW-paketin identiteetit oikein",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-007",
          "name": "Cross-projection end-to-end",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Luo, siirrä ja tallenna cross-link",
          "behavior_or_output": "Link pysyy ja näkyy",
          "critical_constraints": "Ei toista canonical Linkiä",
          "acceptance_observation": "Roundtrip palauttaa saman Linkin",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-008",
          "name": "No legacy runtime",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Tarkasta uusi branchin latauspolku",
          "behavior_or_output": "Ei piilotettua vanhaa editoria eikä duplikaatteja",
          "critical_constraints": "Historialliset sopimukset voivat säilyä arkistona",
          "acceptance_observation": "Käyttöpolussa yksi operation owner",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-009",
          "name": "No source mutation in view operations",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Vaihda topology/fit/sort/preset",
          "behavior_or_output": "CW:n semanttinen diff tyhjä",
          "critical_constraints": "Vain esitystila muuttuu",
          "acceptance_observation": "Data säilyy",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-010",
          "name": "Explicit incomplete status",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Raportoi testitulokset",
          "behavior_or_output": "Erota testattu, ei testattu, design ja toteutettu",
          "critical_constraints": "Ei green väitteitä ilman suoritusta",
          "acceptance_observation": "Audit raportti kertoo oikean evidenssin",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NF_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NF-011",
          "name": "Testaus vasta portilla",
          "scope": "in_scope",
          "specification_status": "acceptance_targets_not_verification",
          "trigger_or_input": "Refaktorointi kesken",
          "behavior_or_output": "Älä aja obsolete suitea ennen sovittua porttia",
          "critical_constraints": "Käyttäjän 13.11 päätös, ei pysyvä kielto testaukselle",
          "acceptance_observation": "Testausohjelma suoritetaan uuden toteutuksen jälkeen",
          "functional_owner": "SceneComposer + PerformanceCoordinator + Diagnostics",
          "ui_location": "Koko sovellus; acceptance regressions",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/known_risks_and_unverified_cases"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/performance_and_verification"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/completion_criteria"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/flowchart_reference_style"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NF",
            "clause_id": "NF-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_012_TO_NF_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_001"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_006_TO_NF_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_004_TO_NF_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_012_TO_NF_005",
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
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_007_TO_NF_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_007"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_021_TO_NF_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LK",
          "property_ref": "REQ_LK_021"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_010_TO_NF_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_009_TO_NF_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_009"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_009"
        },
        "properties": {}
      }
    }
  ]
}
