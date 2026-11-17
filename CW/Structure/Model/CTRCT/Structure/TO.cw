{
  "id": "#CTRCT:Structure:TO",
  "name": "Topologiat, projektiokielet ja näkyvyys — Requirements contract",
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
          "#ABS:Structure:TO"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-001",
          "name": "StructureTree-topologia",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Valitse structure_tree",
          "behavior_or_output": "Näytä johdettu rakenne 3D:nä",
          "critical_constraints": "Ei ole uusi link_type_ref",
          "acceptance_observation": "2D-pyyntö hylätään",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-002",
          "name": "Muut Link-topologiat",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Topologiavalitsin",
          "behavior_or_output": "Visualisoi haluttu eksplisiittinen relaatiotopologia",
          "critical_constraints": "LinkType-sanasto avoin",
          "acceptance_observation": "Tuntematon sallittu type voidaan esittää ilman kovakoodattua kieltoa",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-003",
          "name": "MEMBERS-hierarkia",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Hierarchy/Topology-valinta",
          "behavior_or_output": "Näytä eksplisiittiset jäsenyydet",
          "critical_constraints": "Ei synteettistä kanonista parent-linkkiä",
          "acceptance_observation": "Valitut jäsenyydet vastaavat CW:tä",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-004",
          "name": "Model / all_entities -inventaario",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Valitse model/inventory",
          "behavior_or_output": "Näytä mallin Entity-luettelo esityksenä",
          "critical_constraints": "Ei kanoninen MEMBERS-linkki tai pakotettu 2D Tree",
          "acceptance_observation": "Lista ei luo canonical Linkejä",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-005",
          "name": "Primary Layout Topology",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Layout-asetukset",
          "behavior_or_output": "Määritä rakenteen järjestämisen ensisijainen topologia",
          "critical_constraints": "Ei flow-ohjausta LinkTypejen asemesta",
          "acceptance_observation": "Järjestys voi vaihtua ilman CW-muutosta",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-006",
          "name": "Working Topology",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Navigointitopologian valinta",
          "behavior_or_output": "Ohjaa nuolinäppäinkulku/topology traversal",
          "critical_constraints": "Historiallisesti suunniteltu; ei vahvistettu toteutus",
          "acceptance_observation": "Ei muuta primary layout topologyä",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-007",
          "name": "Rendered Topology Layers",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Visibility/layer-asetukset",
          "behavior_or_output": "Näytä 0..N relaatio- tai linkkikerrosta rinnakkain",
          "critical_constraints": "Erillinen primary ja working topology",
          "acceptance_observation": "Kerroksen piilotus ei poista Linkiä",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-008",
          "name": "LinkType-kohtainen näkyvyys",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Visibility/Link types",
          "behavior_or_output": "Yksittäisen LinkType-layerin on/off",
          "critical_constraints": "Ei vain all-links toggle tavoitetilassa",
          "acceptance_observation": "Yhden tyypin piilotus ei piilota muita",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-009",
          "name": "Näytä/peitä kaikki linkit",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Links ON/OFF",
          "behavior_or_output": "Ohita näkyvyyttä väliaikaisesti",
          "critical_constraints": "Ei korvaa per-type asetusta",
          "acceptance_observation": "Palautus ei hukkaa aiempaa per-type konfiguraatiota",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-010",
          "name": "Events-overlay",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Events",
          "behavior_or_output": "Näytä Event Propertyt ja niiden viitteet valitun sovituksen mukaan",
          "critical_constraints": "Event ei ole pelkkä tavallinen funktio",
          "acceptance_observation": "Kohteet eivät muutu kanonisiksi nodeiksi",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-011",
          "name": "Functions-/Properties-detail layer",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Detail",
          "behavior_or_output": "Näytä sopivan tason Property-sisältö",
          "critical_constraints": "Propertyä ei irroteta omistajastaan",
          "acceptance_observation": "Zoom tai visiblity näyttää oikean Propertyn",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-012",
          "name": "Vertical Sort",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Vertical sort",
          "behavior_or_output": "Järjestä valitun semanttisen topologian mukaan",
          "critical_constraints": "Itsenäinen renderöityihin linkkityyppeihin nähden",
          "acceptance_observation": "Järjestys muuttuu, näkyvät Link-tyypit eivät",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-013",
          "name": "Layout Grammar: Hierarchy",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Sovella hierarkkista esityskieltä 2D:ssä",
          "critical_constraints": "Grammar ei ole LinkType tai NodeType",
          "acceptance_observation": "Kohteet ja Linkit säilyvät",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-014",
          "name": "Layout Grammar: Flowchart",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Sovella flowchartin geometria/porttiprofiilia",
          "critical_constraints": "Käyttää yhteistä editointimekanismia",
          "acceptance_observation": "Sama CW ei muutu kielen vaihdosta",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-015",
          "name": "Layout Grammar: Matrix",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä matriisipohjainen geometria",
          "critical_constraints": "Ei 2D StructureTree -autopolku",
          "acceptance_observation": "Matriisi on johdettu asettelu",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-016",
          "name": "Layout Grammar: Relational Schema",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä Entity/Property-rowt skeemana",
          "critical_constraints": "Ei uusi semanttinen Propertytyyppi",
          "acceptance_observation": "Property ja Link identity säilyvät",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-017",
          "name": "Layout Grammar: Timeline",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä aikajanageometria ja monen ankkurin elementit",
          "critical_constraints": "Ei päättelyä ajallisista suhteista pelkän x-koordinaatin perusteella",
          "acceptance_observation": "Linkit noudattavat eksplisiittistä mallia",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-018",
          "name": "General korvaa Mindmap-nimityksen",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee General",
          "behavior_or_output": "Näytä General ilman mindmap-topologian luontia",
          "critical_constraints": "Mindmap obsolete nimitys, ei uusi layout eikä NodeType",
          "acceptance_observation": "Valikossa ei uutena Mindmap layoutia",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-019",
          "name": "Vanhan mindmap-id:n lukuyhteensopivuus",
          "scope": "ingress_compatibility_only",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Restore vanha id",
          "behavior_or_output": "Tulkitaan vanhaksi esitystilan tunnisteeksi",
          "critical_constraints": "Ei automaattista General-semanttista muutosta",
          "acceptance_observation": "Ei tiedon häviämistä tai semanttista arvausta",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "ingress_compatibility_only",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-019"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-020",
          "name": "Semantic Zoom",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Zoomaa/projection detail",
          "behavior_or_output": "Näytä enemmän tai vähemmän eksplisiittisiä kohdepintoja",
          "critical_constraints": "Ei muuta canonical contentia",
          "acceptance_observation": "Tarkat Property/Link-kohteet avautuvat valittaessa",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_021",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-021",
          "name": "Fallback tuntemattomalle graafiprofiilille",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "CW:ssä tunnistamaton esitysprofiili",
          "behavior_or_output": "Näytä geneerinen kohde tai diagnostiikka",
          "critical_constraints": "Ei muunneta hiljaisesti toiseksi canonical typeksi",
          "acceptance_observation": "Käyttäjä näkee olemassa olevan datan",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-021"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
