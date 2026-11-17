{
  "id": "#CTRCT:Structure:ST",
  "name": "Schema-, Timeline- ja VALUE-kohdistusnäytöt — Requirements contract",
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
          "#ABS:Structure:ST"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-001",
          "name": "Schema Entity -ruutu",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Schema projection",
          "behavior_or_output": "Näytä kanonisen Entityn attribuuttirivit",
          "critical_constraints": "Rowt eivät ole omia canonical Entityjä",
          "acceptance_observation": "Oikea Entity näkyy ruudun omistajana",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-002",
          "name": "Schema Property row",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Click Schema row",
          "behavior_or_output": "Palauta owner-scoped Property ref",
          "critical_constraints": "Row ei ole uusi Property",
          "acceptance_observation": "Oikea attribuutti valitaan",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-003",
          "name": "Schema VALUE presentation",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Näytä VALUE-slot",
          "behavior_or_output": "Näytä erillinen noncanonical target",
          "critical_constraints": "Ei muuta canonical Property arvoa",
          "acceptance_observation": "Inspector erottaa VALUEn Propertyn semantiikasta",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-004",
          "name": "Schema row Relation endpoint",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Vedä row anchor",
          "behavior_or_output": "Käytä canonical Property -targettia",
          "critical_constraints": "Ei lähintä Entity-center-targettia",
          "acceptance_observation": "Link osoittaa riviin",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-005",
          "name": "Schema VALUE StateBind target",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Valitse VALUE-ankkuri",
          "behavior_or_output": "Käytä eksplisiittistä VALUE-target intentiä",
          "critical_constraints": "Linkin tallennettava endpoint silti omistavan Entityn Property",
          "acceptance_observation": "Kohde ei hyppää row Relationiin",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-006",
          "name": "Schema cell labels",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Inspector/render",
          "behavior_or_output": "Näytä näkyvät tunnetut kentät",
          "critical_constraints": "Ei automaattisia reserved state fieldsejä",
          "acceptance_observation": "Free-form data voidaan näyttää ilman luokittelua",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-007",
          "name": "Timeline anchor roles",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Timeline elementti",
          "behavior_or_output": "Tarjoa useita sisäisiä ankkureita",
          "critical_constraints": "Ei omaa Timeline link-implementationia",
          "acceptance_observation": "Ankkurit toimivat yhteisesti",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-008",
          "name": "Cross-Property Link",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Schema → toinen projektio",
          "behavior_or_output": "Sama canonical Link esitetään molemmissa",
          "critical_constraints": "Owner scope säilyy",
          "acceptance_observation": "Viiva seuraa oikeaa riviä",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_ST_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "ST-009",
          "name": "VALUE read-only in dc-temp runtime",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä valitsee VALUE",
          "behavior_or_output": "Näyttö ja kohdistus, ei simulaatioajuria",
          "critical_constraints": "Runtime VALUE authoring/simulation deferred",
          "acceptance_observation": "Ei luoda state-prosessia",
          "functional_owner": "ProjectionDetail + TargetResolver + UniversalAnchor",
          "ui_location": "Schema/Timeline projection + Property Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/1"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/semantic_targets"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:ST",
            "clause_id": "ST-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
