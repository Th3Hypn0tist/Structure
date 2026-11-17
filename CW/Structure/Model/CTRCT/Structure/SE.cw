{
  "id": "#CTRCT:Structure:SE",
  "name": "Osumatestaus, Selection, Focus ja Inspector-linkitys — Requirements contract",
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
          "#ABS:Structure:SE"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-001",
          "name": "Entity pick",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q38_backface_editing_allowed",
          "trigger_or_input": "Click renderöityä Entityä",
          "behavior_or_output": "Normalisoi canonical Entity ref",
          "critical_constraints": "Occurrence id ei korvaa canonical refiä Päällekkäisyystapauksessa näkyvä 3D-node on valintakohde 2D-noden sijaan; ei klikkauskierrätystä 2D-nodeen. 2D-noden valinta sallitaan sekä etu- että takapuolelta; sama canonical identity ja write-lock-käytäntö kumpaankin.",
          "acceptance_observation": "Inspector avaa juuri valitun Entityn Kun 3D-node on ruudulla 2D-noden edessä, klikkaus valitsee 3D-noden. Kameran siirtyminen 2D-tason taakse ei estä 2D-noden normaalia valintaa silloin, kun se on näkyvissä.",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_interaction",
              "original_source_label": "Käyttäjän vastaus kysymykseen 38 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-002",
          "name": "Property pick",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Click Property-rowta",
          "behavior_or_output": "Normalisoi entity_ref/property_ref",
          "critical_constraints": "Omistajan identiteetti pakollinen",
          "acceptance_observation": "Oikea Property valitaan usean saman id:n tapauksessa",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-003",
          "name": "Link pick",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Click viivaa tai Link-listaa",
          "behavior_or_output": "Palauta Linkin owner-scoped Property identiteetti",
          "critical_constraints": "Viiva ei ole uusi Link",
          "acceptance_observation": "Inspector näyttää linkin lähdedatan",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-004",
          "name": "VALUE pick",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Click näkyvää Schema VALUE -kohdetta",
          "behavior_or_output": "Erota ei-kanoninen value target",
          "critical_constraints": "Ei uusi Property tai Entity",
          "acceptance_observation": "Kohdistus pysyy erillään Property-rowsta",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-005",
          "name": "Päällekkäiset Linkit",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Click päällekkäisiin viivoihin",
          "behavior_or_output": "Pyydä eksplisiittinen disambiguointi",
          "critical_constraints": "Ei arvausta geometrian tai järjestyksen perusteella",
          "acceptance_observation": "Haluttu Link voidaan valita yksiselitteisesti",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-006",
          "name": "3D raycast",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q36_3d_pick_priority_over_2d",
          "trigger_or_input": "Pointer 3D-kohteeseen",
          "behavior_or_output": "Muodosta yhteinen selection target",
          "critical_constraints": "Ei renderer-kohtaista semanttista selectionia 3D-node peittää 2D-noden: 3D:n valinta on etusijalla riippumatta niiden world-depth-järjestyksestä.",
          "acceptance_observation": "Sama Inspector-toiminto kuin 2D Klikkaus peittävässä 3D-nodessa valitsee kyseisen 3D-noden, ei sen takana näkyvää 2D-nodea.",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-007",
          "name": "2D plane hit-test",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q38_backface_editing_allowed",
          "trigger_or_input": "Pointer planar-kohteeseen",
          "behavior_or_output": "Laske local 2D osuma world-interaktiosta",
          "critical_constraints": "Transform huomioidaan 2D-noden poimiminen ei ohita ruudulla peittävää 3D-nodea; käyttäjä voi muuttaa kamerakulmaa päästäkseen 2D-nodeen. 2D-tason hit-test hyväksyy myös takapuolen osumat; niitä ei suodateta pois pelkän puolen perusteella.",
          "acceptance_observation": "Oikea Entity/Property/Link löytyy 2D-nodea voi klikata normaalisti, kun se ei ole 3D-noden peittämä. Takapuolelta osuttu näkyvä 2D-node valitaan ja sitä voi raahata/editoida samalla interaktiopolulla kuin etupuolelta.",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_interaction",
              "original_source_label": "Käyttäjän vastaus kysymykseen 38 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-008",
          "name": "Single selection",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Yksittäinen click",
          "behavior_or_output": "Aseta yksi valittu kohde",
          "critical_constraints": "Ei muuta focus automaattisesti ilman päätettyä toimintoa",
          "acceptance_observation": "Valittu kohde korostuu",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-009",
          "name": "Multi selection",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Modifier + click/box select",
          "behavior_or_output": "Lisää tai poista canonical selection setistä",
          "critical_constraints": "Ei duplicate canonical identityä",
          "acceptance_observation": "Toiminnot kohdistuvat oikeaan joukkoon",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-010",
          "name": "Selection clear",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Klikkaa tyhjää/nollaa valinta",
          "behavior_or_output": "Poista selection",
          "critical_constraints": "Ei muuta focus/root-kontekstia",
          "acceptance_observation": "Inspector päivittää tilan",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-011",
          "name": "Selection across projections",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Valitse sama Entity 2D:ssä",
          "behavior_or_output": "Korosta täsmälleen sama canonical ID 3D:ssä",
          "critical_constraints": "Identity ei perustu labeliin",
          "acceptance_observation": "Esiintymät tunnistuvat samaksi",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-012",
          "name": "Selection vs occurrence",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Valitse occurrence",
          "behavior_or_output": "Tallenna canonical ref + valinnainen occurrence context",
          "critical_constraints": "Projection instance ei uusi Entity",
          "acceptance_observation": "Semanttinen komento osuu oikeaan omistajaan",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-013",
          "name": "Selection restore revisionin jälkeen",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Lataa hyväksytty uusi snapshot",
          "behavior_or_output": "Säilytä vain kelvollinen selection",
          "critical_constraints": "Stale viitteet hylätään",
          "acceptance_observation": "Delete-kohteen selection poistuu",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-014",
          "name": "Focus ei tyhjennä selectionia",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Vaihda focus tai topology",
          "behavior_or_output": "Säilytä canonical selection",
          "critical_constraints": "Navigointi on erillinen",
          "acceptance_observation": "Inspector edelleen näyttää kohteen",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-015",
          "name": "3D–2D feedback echo",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "S3D lähettää valintasanoman",
          "behavior_or_output": "Päivitä editorin selection vain kerran",
          "critical_constraints": "Estä viestien echo-loop",
          "acceptance_observation": "Ei kahden pinnan valintavärinää",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-016",
          "name": "Hover ja selection eri tilat",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Pointer hover",
          "behavior_or_output": "Näytä kohdevihje muuttamatta selectionia",
          "critical_constraints": "Hover ei saa luoda edit-committia",
          "acceptance_observation": "Vasta click valitsee",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-017",
          "name": "Stale selection intent",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Eri source_revision viesti",
          "behavior_or_output": "Hylkää tai sovita täsmällisesti",
          "critical_constraints": "Vanha intent ei kirjoita uuden revision yli",
          "acceptance_observation": "Vain hyväksytyn revision intent vaikuttaa",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SE_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SE-018",
          "name": "Inspector exact-target",
          "scope": "in_scope",
          "specification_status": "current_locked_and_committed_parts",
          "trigger_or_input": "Valittu Entity/Property/Link/VALUE",
          "behavior_or_output": "Renderöi oikeat kentät kyseiselle kohdeluokalle",
          "critical_constraints": "Ei Link Propertyn rinnastamista Entityyn",
          "acceptance_observation": "Inspector kohdistuu identiteetin mukaisesti",
          "functional_owner": "SelectionIdentity + InteractionController + SpatialHitTest",
          "ui_location": "Canvas + Inspector / selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/0"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SE",
            "clause_id": "SE-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
