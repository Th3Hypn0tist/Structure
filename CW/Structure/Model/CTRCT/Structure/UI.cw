{
  "id": "#CTRCT:Structure:UI",
  "name": "Käyttöliittymä, kontekstit ja asetukset — Requirements contract",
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
          "#ABS:Structure:UI"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-001",
          "name": "Yksi sovelluksen ohjauspinta",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Avaa Structure",
          "behavior_or_output": "Näytä yksi yhteinen toolbar/Inspector",
          "critical_constraints": "Ei kahta täydellistä UIta 2D/3D:lle",
          "acceptance_observation": "Käyttäjä ei näe kahden sovelluksen rinnakkaisia ohjaimia",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-002",
          "name": "File/Source – CW-lähteen elinkaari ilman normaalia Saveä",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "File/Source-valikon käyttö",
          "behavior_or_output": "Tarjoa CW:n New, Open, Reload, Save As -vientikopio, Source-vaihto ja varatun lähteen Duplicate. CW:n hyväksytyt muutokset tallennetaan autocommitilla, eikä normaalia File → Save -toimintoa tarvita.",
          "critical_constraints": "Save As on erillinen CW-vientikopio eikä vaihda aktiivista lähdettä. Käyttäjän ProjectionSpace-persistenssi ei ole sama asia kuin CW-lähteen tallennus. AIGMos expose on erillinen ingress eikä anna CIC-/koodi-import-vastuuta.",
          "acceptance_observation": "Käyttäjä löytää File/Source-valikosta lähdeoperaatiot; hyväksytty CW-muutos säilyy ilman Saveä ja Save As jättää alkuperäisen aktiiviseksi.",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-002"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "FI-001/003/004/005/006/011/015; 15.11 user decisions",
            "doc_evidence_ref": "#DOC:Structure:UI/UI-002",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-003",
          "name": "Projection/View-valikko yhden projektion per ketju -mallissa",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Projection/View-valikon käyttö",
          "behavior_or_output": "Valitse, näytä, piilota, poista tilapäisesti ja muokkaa olemassa olevia hierarkiaketjukohtaisia projektioesityksiä. Uusi parentiton hierarkiaketju saa automaattisesti yhden projektion; saman ketjun rinnakkaisinstanssia ei luoda valikosta.",
          "critical_constraints": "Yksi projektio parentitonta hierarkiaketjua kohti (Q50). Projection-only Remove ei poista CW-Entityjä tai Linkkejä; Reload palauttaa automaattisesti muodostettavat ketjujen projektiot (Q52).",
          "acceptance_observation": "Valikosta tehty topologian tai näkymän vaihto säilyttää projektioiden lukumäärän. Uusi parentiton ketju saa yhden projektion; saman ketjun toistuva valinta ei luo duplikaatteja.",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-003"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "Q50/Q52; PR-001/002/005/022",
            "doc_evidence_ref": "#DOC:Structure:UI/UI-003",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-004",
          "name": "Visibility menu",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Projection/View",
          "behavior_or_output": "Link layerit, events, detail, piilotus",
          "critical_constraints": "Ei muokkaa CW:tä",
          "acceptance_observation": "Per-type näkyvyyssäätö saavutettavissa",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-005",
          "name": "Layout settings",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Projection + layout handle",
          "behavior_or_output": "Sibling Auto Align, sort, mode, array width",
          "critical_constraints": "Useat entrypointit saavat käyttää yhtä ohjainkomponenttia",
          "acceptance_observation": "Sama asetus tarkoittaa samaa funktiota",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-006",
          "name": "Navigation toolbar",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Canvas/Header context",
          "behavior_or_output": "Fit/Center, hierarchy nav, zoom",
          "critical_constraints": "Ei renderöijäkohtaisia duplicate-komentoja",
          "acceptance_observation": "Sama ohjain toimii 2D/3D scenessä",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-007",
          "name": "Entity Inspector",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Valitse Entity",
          "behavior_or_output": "Näytä Entity edit/property/owned Linkit",
          "critical_constraints": "Ei yleisiä Projection-asetuksia",
          "acceptance_observation": "Kohteen tiedot tarkat",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-008",
          "name": "Property Inspector",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Valitse Property",
          "behavior_or_output": "Näytä edit/target/owner-kentät",
          "critical_constraints": "Owner-scoped identity",
          "acceptance_observation": "Ei väärän Entityn Propertyä",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-009",
          "name": "Link Inspector",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Valitse Link",
          "behavior_or_output": "Näytä owner, type, direction, endpoint, delete, rewire",
          "critical_constraints": "Ei pelkän renderiviivan muokkausta",
          "acceptance_observation": "Link identity säilyy",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-010",
          "name": "Selection context",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Monivalinta",
          "behavior_or_output": "Batch, merge ja soveltuvat operaatiot",
          "critical_constraints": "Ei yksittäisen kohteen toiminnon pakotusta valintajoukolle",
          "acceptance_observation": "Soveltuvat batch-työkalut",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-011",
          "name": "Settings",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Sovelluksen asetukset",
          "behavior_or_output": "Globaali käyttöliittymä- ja diagnostiikkaosasto",
          "critical_constraints": "Ei sekoiteta Projection-tasoon",
          "acceptance_observation": "Tila ja vastuut selkeät",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-012",
          "name": "Yhteinen WebGUI context menu",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Kontekstikohtainen menu-avausele (esim. right click); layout handlen double-click avaa sovitun settings context menun",
          "behavior_or_output": "Yksi geneerinen component",
          "critical_constraints": "Yhteinen komponentti ei tunne Structure/CW/Flowchart-semantiikkaa. Noden double-click varattu Center-toiminnolle (Q55); ei yleistä node-doubleclick-menua.",
          "acceptance_observation": "Sama menu API eri kohteissa",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-013",
          "name": "Context menu deklaratiivinen rajapinta",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Caller muodostaa menu contextin",
          "behavior_or_output": "id,kind,title,position,choices,fields,values,enabledWhen,onSubmit/onChoose,data",
          "critical_constraints": "Ei dialogiin kovakoodattuja semantiikkoja",
          "acceptance_observation": "Dynaamiset kentät toimivat",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-014",
          "name": "Context menu cancel/apply",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Menu auki",
          "behavior_or_output": "Komponentti omistaa focus/render/close",
          "critical_constraints": "Ei joka työkalulle oma lifecycle",
          "acceptance_observation": "Esc/Cancel ei tee kirjoitusta",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-015",
          "name": "Node data editor",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Inspector/context",
          "behavior_or_output": "Edit kentät yhteisessä menussa",
          "critical_constraints": "Ei window.prompt legacyä",
          "acceptance_observation": "Tallentuva muutos käyttää EditorCommandia",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-016",
          "name": "Generic element label editor",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q55_inspector_name_edit",
          "trigger_or_input": "Inspectorin nimen muokkauskenttä; noden labelin double-click ei avaa editoria",
          "behavior_or_output": "Yhteinen nimen/labelin editointikomponentti käytettävissä Inspectorissa; hyväksytty nimen muutos kirjoitetaan CW:hen",
          "critical_constraints": "Noden kaksoisklikkaus, myös labelin päällä, tekee aina Centerin. Ei erillistä Flowchart/General-dialogia. Kanoninen identiteetti säilyy.",
          "acceptance_observation": "Nimen muokkaus Inspectorissa päivittää näkyvän labelin; kaksoisklikkaus labeliin keskittää kameran avaamatta editoria.",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "Entity Inspector / name field",
          "ui_location_status": "user_confirmed_q55_for_node_name",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-07",
            "status": "aligned_with_current_decision",
            "source": "Q55",
            "remark": "Inspector rename; label doubleclick centers, not edits."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-017",
          "name": "Child-group settings menu",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Double click layout handle",
          "behavior_or_output": "Näytä mode/array-width asetus",
          "critical_constraints": "Sama WebGUI context menu",
          "acceptance_observation": "Group setting persistenssi oikea",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-018",
          "name": "Palette / add menu",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Canvas/Add",
          "behavior_or_output": "Tarjoa eksplisiittiset node-profiilit",
          "critical_constraints": "Ei profile → NodeType inference",
          "acceptance_observation": "Luonti tuottaa valitun tyypin",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-019",
          "name": "Error report / diagnostics",
          "scope": "in_scope",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Startup failure / action error",
          "behavior_or_output": "Näytä hallittu virheraportti",
          "critical_constraints": "Älä väitä testejä läpäistyiksi",
          "acceptance_observation": "Käyttäjä näkee ymmärrettävän virheen",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-019"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_UI_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "UI-020",
          "name": "Browser testing settings (historical plan)",
          "scope": "deferred",
          "specification_status": "user_agreed_ui_context_with_specific_legacy_not_reintroduced",
          "trigger_or_input": "Settings / browser tests",
          "behavior_or_output": "Näytä testitulos dialogissa mahdollisessa jatkototeutuksessa",
          "critical_constraints": "Historiallinen idea; ei P0 dc-temp -vaatimus",
          "acceptance_observation": "UI-polku erotettu tuotantotoiminnoista",
          "functional_owner": "SurfaceHost + WebGUI primitives + UIContextRouter",
          "ui_location": "File/Source, Projection/View, Inspector, Selection context, Settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/shared_context_menu"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/webgui_context"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "deferred",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:UI",
            "clause_id": "UI-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_004_TO_UI_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_005_TO_UI_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_005"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_015_TO_UI_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_015"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_UI_003",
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
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_022_TO_UI_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_022"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_TO_008_TO_UI_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:TO",
          "property_ref": "REQ_TO_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LY_019_TO_UI_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_019"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_004_TO_UI_006",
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
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SE_018_TO_UI_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SE",
          "property_ref": "REQ_SE_018"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SE_018_TO_UI_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SE",
          "property_ref": "REQ_SE_018"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_011_TO_UI_009",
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
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_HG_004_TO_UI_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:HG",
          "property_ref": "REQ_HG_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_UI_012_TO_UI_013",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_UI_012_TO_UI_014",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_014"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_UI_012_TO_UI_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_017"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_UI_013_TO_UI_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NF_010_TO_UI_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NF",
          "property_ref": "REQ_NF_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:UI",
          "property_ref": "REQ_UI_019"
        },
        "properties": {}
      }
    }
  ]
}
