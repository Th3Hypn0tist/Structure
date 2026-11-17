{
  "id": "#CTRCT:Structure:NV",
  "name": "Kamera, navigointi ja hierarkiaselailu — Requirements contract",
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
          "#ABS:Structure:NV"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-001",
          "name": "Pan",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Pointer-drag navigointitilassa",
          "behavior_or_output": "Siirrä kameran kohdistusta",
          "critical_constraints": "Ei vedä Entityä ilman explicit edit gesturea",
          "acceptance_observation": "Näkyvä maailma liikkuu hallitusti",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-002",
          "name": "Zoom",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Wheel tai ohjain",
          "behavior_or_output": "Muuta kameran etäisyyttä",
          "critical_constraints": "Wheel delta ei saa aiheuttaa kohtuuttoman hidasta zoomia",
          "acceptance_observation": "Suurenkin CW:n zoom toimii",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-003",
          "name": "Orbit",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Drag 3D-navigoinnissa",
          "behavior_or_output": "Käännä 3D-kameraa",
          "critical_constraints": "Ei muuta projektioinstanssien rotationia",
          "acceptance_observation": "Kamera liikkuu mallin ympärillä",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-004",
          "name": "Fit",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Fit-painike",
          "behavior_or_output": "Sovita näkyvät solmut kameraan FOV:n ja aspectin huomioiden",
          "critical_constraints": "Near/far clip pidettävä näkyvyydessä",
          "acceptance_observation": "Sisältö ei katoa Fitin jälkeen",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-005",
          "name": "Center",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q54_q55_all_node_doubleclick_center",
          "trigger_or_input": "Kaksoisklikkaa mitä tahansa noden aluetta, myös tekstiä (Center). Mahdolliset erilliset Center-ohjaimet kutsuvat samaa toimintoa.",
          "behavior_or_output": "Keskitä aktiivinen kamera kaksoisklikatun noden sijaintiin samalla yhteisen scenen kameralla.",
          "critical_constraints": "Ei muuta CW:n semanttista Entity/Link-sisältöä, noden sijaintia eikä projektiota. Noden tekstin kaksoisklikkaus on myös Center, ei rename. Layout handle on erillinen interaktiokohde.",
          "acceptance_observation": "Kaksoisklikkaa noden runkoa ja nimeä: kummassakin tapauksessa kamera keskittää noden eikä nimieditori avaudu. Projektioselect ei siirrä kameraa.",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-07",
            "status": "aligned_with_current_decision",
            "source": "Q54/Q55",
            "remark": "Node double click centers (including label); rename occurs in Inspector."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-006",
          "name": "Näkymärajauksen Fit",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Valittu projektio/scope",
          "behavior_or_output": "Sovita kyseiseen näkyvään sisältöön",
          "critical_constraints": "Ei pakotettua kaikki-entiteetit 2D-layoutia",
          "acceptance_observation": "Näkyvät kohteet mahtuvat näkyvyyteen",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-007",
          "name": "Focus Entityyn",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Kohteen focus-toiminto",
          "behavior_or_output": "Navigoi kohteen kontekstiin",
          "critical_constraints": "Ei automaattisesti poista selectionia. Pelkkä projektion valinta tai focusin muutos ei automaattisesti keskitä kameraa; eksplisiittinen noden kaksoisklikkaus suorittaa Centerin (Q54).",
          "acceptance_observation": "Focus vaihtelee selectionin pysyessä",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-008",
          "name": "Rootin vaihto — sama toiminto nuolinäppäimillä ja Set as root -komennolla",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15",
          "trigger_or_input": "Navigoi haluttuun Nodeen nuolinäppäimillä TAI valitse sen context menusta Set as root",
          "behavior_or_output": "Molemmat syöttötavat asettavat saman projektion root-refin ja laskevat generaatiorajauksen siitä alaspäin. Molemmat käyttävät samaa root-vaihtomekanismia.",
          "critical_constraints": "Navigation/focus/root ovat esitystilaa; kanoninen parent, Entity ja Link eivät muutu. Noden valinta ei itsessään tarkoita uutta projektion instanssia.",
          "acceptance_observation": "Nuolinäppäimillä B:hen navigoinnin ja B:n Set as root -valinnan jälkeen projektion root ja näkyvät generaatiot ovat samat.",
          "functional_owner": "InteractionController + NavigationState (syötteet) -> ProjectionState (rootin omistus)",
          "ui_location": "Yhteinen scene: näppäimistönavigointi; Noden context menu: Set as root",
          "ui_location_status": "user_confirmed_2026_11_15",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän vahvistus: tämä ei ole uusi erillinen projektiofeature vaan sama navigointimekanismi vaihtoehtoisella käyttöeleellä.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-009",
          "name": "Parent/up",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Hierarkianavigointi",
          "behavior_or_output": "Siirry yksi taso ylöspäin",
          "critical_constraints": "Multi-parent tapauksessa polkuvalinta täsmällinen",
          "acceptance_observation": "Paluu oikealle yläsolmulle",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-010",
          "name": "Child/down",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Hierarkianavigointi",
          "behavior_or_output": "Siirry lapsikohteeseen",
          "critical_constraints": "Käytä valittua working topologyä jos se toteutetaan",
          "acceptance_observation": "Lapsikohde vastaa relaatioita",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-011",
          "name": "Sivusuuntainen sibling navigation",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Nuolinäppäimet / navigointipainikkeet",
          "behavior_or_output": "Siirry valitussa järjestyksessä",
          "critical_constraints": "Ei päätä semantiikkaa ruudun x-arvosta",
          "acceptance_observation": "Sibling-järjestys toistettava",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-012",
          "name": "Navigointihistoria",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Navigate/Back",
          "behavior_or_output": "Palauta aiempi focus/path",
          "critical_constraints": "History on esitystilaa",
          "acceptance_observation": "Edellinen sijainti löytyy",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-013",
          "name": "Monivanhempaisen kulkureitin muisti",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Saman Entityn monta parent-polkua",
          "behavior_or_output": "Säilytä aktivoitu polku",
          "critical_constraints": "Entityä ei monisteta",
          "acceptance_observation": "Up palaa käyttäjän kulkeman polun mukaan",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-014",
          "name": "Zoom/selection erillisyys",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Zoomaa valitun Entityn ympärillä",
          "behavior_or_output": "Kamera muuttuu, selection pysyy",
          "critical_constraints": "Ei CW:n mutationia",
          "acceptance_observation": "Inspector säilyttää kohteen",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-015",
          "name": "Näppäimistön navigointifokus",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Canvas saa fokuksen",
          "behavior_or_output": "Pikanäppäimet ohjataan aktiiviseen projektiokontekstiin",
          "critical_constraints": "Ei kaapata tekstikentän näppäimiä",
          "acceptance_observation": "Oikea toiminto aktiivisessa contextissa",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_NV_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "NV-016",
          "name": "Projektiokohtainen navigointiscope",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q54_project_select_without_camera_jump",
          "trigger_or_input": "Valitse projektio",
          "behavior_or_output": "Vaihtaa aktiivisen projektion navigointikontekstin muuttamatta kameran nykyistä posea.",
          "critical_constraints": "Toisen projektion valinta ei liikuta kameraa eikä muokkaa muiden projektioiden layoutia. Focus/selection ja camera ovat erillisiä.",
          "acceptance_observation": "Projektio A → projektio B: valinta/scope vaihtuu, kamera pysyy paikallaan; Fit/Center toimii vasta eksplisiittisestä käskystä.",
          "functional_owner": "InteractionController + CameraState + NavigationState",
          "ui_location": "Yhteinen canvas + Navigation / Projection -ohjaimet",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/navigation"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/6"
            },
            {
              "source": "StructureProjector_Consolidated_Specification_Handover_v1.2.0.json",
              "json_pointer": "/spatial_navigation"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/1"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:NV",
            "clause_id": "NV-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
