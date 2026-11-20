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
          "name": "Tarkastelujuuren vaihto samassa projektiossa",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15",
          "trigger_or_input": "Nuolinäppäimillä navigointi haluttuun nodeen tai Node context → Set as root",
          "behavior_or_output": "Kumpikin käyttöliittymäpolku asettaa saman olemassa olevan projektion tarkastelujuuren valittuun kanoniseen Entityyn ja laskee Generations/Depth-rajan tästä näkymäjuuresta. Aktiivisen hierarkiaketjun projektioiden lukumäärä ei muutu.",
          "critical_constraints": "Tarkastelujuuri ei ole kanonisen Entityn parent- eikä #-root-identiteetin muutos. Näkymäjuuren vaihtuminen kuuluu esitystilaan, ei CW-committiin. Selection, focus ja yksi yhteinen kamera säilyvät erillisinä; Set as root ei automaattisesti liikuta kameraa.",
          "acceptance_observation": "Navigoi B:hen nuolinäppäimillä ja valitse B Set as root -toiminnolla: sama näkymäjuuri ja generaatiot. CW Entity/Link-diff tyhjä, projektiomäärä ennallaan.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true
          }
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
          "name": "Parent/up nykyisen navigointipolun mukaan",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Navigointikontekstin Parent/up-toiminto",
          "behavior_or_output": "Siirrä navigointia valitun työtopologian kulkureitin edelliseen parent-kohteeseen, säilyttäen täsmällinen kanoninen Entity-ID ja mahdollinen multi-parent-reittikonteksti.",
          "critical_constraints": "Jos Entityllä on useita sallittuja parent-polkuja, parentia ei arvata nimen, geometrian tai viimeksi piirretyn viivan perusteella. Näkymäjuuren vaihto seuraa samaa mekanismia kuin Set as root, ei kanonista reparentointia.",
          "acceptance_observation": "Monivanhempaiselta B:ltä Parent/up palauttaa aktivoinnissa käytetyn parentin; CW:n Link-suhteet ja yhteinen kamera eivät muutu.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true
          }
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
          "name": "Child/down eksplisiittisellä hierarkiareitillä",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Navigointikontekstin Child/down-toiminto",
          "behavior_or_output": "Siirrä valitun navigointireitin soveltuvaan eksplisiittiseen lapsikohteeseen ja käytä samaa tarkastelujuuren vaihtomekanismia kuin Set as root, kun navigointi muuttaa näkymäjuurta.",
          "critical_constraints": "Working Topology on suunniteltu erillinen ohjaus (TO-006), eikä tämä ehto väitä sitä jo toteutetuksi. Lapsi valitaan kanonisesta relaatiosta, ei renderöintigeometriasta; ei Entity- tai Link-muutosta.",
          "acceptance_observation": "Child/down siirtyy nykyisen reitin eksplisiittiseen lapseen. Tarkastelujuuri ja Depth käyttäytyvät kuin vastaava Set as root; CW muuttumaton.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true
          }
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
          "name": "Sibling-navigointi ilman geometriapohjaista semantiikkaa",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Navigoinnin left/right-sisarustoiminto tai vastaava näkyvä ohjain",
          "behavior_or_output": "Siirrä aktiivista navigointikontekstia saman parent-reitin sisarukseen olemassa olevan valitun järjestyksen mukaan ja säilytä aktivoitu parent-polku.",
          "critical_constraints": "Sisaruutta ei päätellä world-x/world-y-koordinaatista, renderöityjen viivojen läheisyydestä eikä samaa Entityä esiintyvän occurrence-esityksen sijainnista. Navigointi ei tee Link-rewirea tai kameran automaattista Centeriä.",
          "acceptance_observation": "A:n sisaruksen valinta seuraa eksplisiittistä sibling-järjestystä; sama kanoninen Entity ja path ovat käytettävissä seuraavassa Parent/up-operaatiossa ilman CW-diffiä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true
          }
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
          "name": "Monivanhempaisen aktiivisen navigointipolun säilyttäminen",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Sama kanoninen Entity näkyy vähintään kahdessa hierarkiareitissä ja käyttäjä navigoi jompaakumpaa",
          "behavior_or_output": "Säilytä käyttäjän aktivoima esiintymä-/reittikonteksti erillään kanonisesta Entity-identiteetistä, jotta Parent/up ja muut suhteelliset navigointitoimet kohdistuvat siihen kulkureittiin, jota käyttäjä käytti.",
          "critical_constraints": "Multi-parent-konteksti on näkymä- ja navigointitilaa, ei uusi Entity tai Link. Reittiä ei rekonstruoida sattumanvaraisesta renderijärjestyksestä; yhden projektion useat topologia-occurrencet eivät luo rinnakkaista projektiota. Aktivoidun occurrence-esityksen reittikonteksti tallentaa eksplisiittisen projektion juuren ja sitä kautta kuljetun järjestetyn kanonisten Linkien reitin. Parent/up käyttää reitin viimeistä eksplisiittistä edeltäjää. Jos kanoniseen valintaan liittyy useita sallittuja parent-polkuja eikä aktiivista reittiä ole, mitään niistä ei valita satunnaisesti: tarvitaan käyttäjän eksplisiittinen reittivalinta.",
          "acceptance_observation": "Navigoi reittiä A→C→D ja sitten B→C→D: sama D:n kanoninen Entity-ID säilyy; Parent/up palauttaa kumpaankin reittiin kuuluvan oikean predecessor-kohteen. Polulla A→C→D: D→Parent palauttaa C:n ja seuraava Parent A:n; polulla B→C→D vastaavasti C:n ja sitten B:n. Kanoninen D ei monistu.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true,
            "current_release_2026_11_20": {
              "task": "C-04",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Explicit route context is necessary and sufficient for multi-parent navigation",
              "route_context": [
                "projection_root_entity_ref",
                "ordered_explicit_hierarchy_link_refs_from_root_to_selection",
                "selected_canonical_entity_ref"
              ],
              "parent_action": "Consume last edge of active route; no inference from visual location or arbitrary parent search.",
              "child_action": "Follow an explicit eligible child edge in current route context; if ambiguous and no selected route, require explicit user target.",
              "contextless_ambiguous_selection": "No invented parent choice. Keep canonical selection but ask for explicit route activation before relative traversal.",
              "no_persistent_CW_state": true,
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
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
          "name": "Projektion valinta vaihtaa navigointiscopea, ei yhteistä kameraa",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q54_project_select_without_camera_jump",
          "trigger_or_input": "Käyttäjä valitsee toisen parentittoman hierarkiaketjun projektion",
          "behavior_or_output": "Vaihda aktiivinen projektio- ja navigointikonteksti uuteen ketjuun säilyttäen yhteisen scenen kameran senhetkinen pose. Fit ja Center ovat erillisiä eksplisiittisiä kameratoimia.",
          "critical_constraints": "Yhdellä hierarkiaketjulla on yksi projektio. Projektioselect ei muuta toisen projektion Layoutia, kanonista CW:tä tai valitun kameran posea. Focus/selection/root käsitellään erikseen; kameran muutosta ei piiloteta navigointitoimintoon.",
          "acceptance_observation": "A→B-projektiovalinta: aktiivinen navigointikonteksti vaihtuu, mutta kamera ei liiku. Vasta eksplisiittinen Fit/Center muuttaa kameraa.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_NAVIGATION_VIEW_ROOT_RECONCILIATION",
            "basis": "Q50/Q54; NV-008–013/016; TO-006; PR-010/017",
            "historical_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_013_TO_NV_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_013_TO_NV_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_NV_008",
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
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_011_TO_NV_008",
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
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_008_TO_NV_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_008_TO_NV_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_013_TO_NV_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_NV_016",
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
          "entity_ref": "#CTRCT:Structure:NV",
          "property_ref": "REQ_NV_016"
        },
        "properties": {}
      }
    }
  ]
}
