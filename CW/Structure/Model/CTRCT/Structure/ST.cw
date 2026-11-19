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
          "name": "Schema-Entity-ruutu näyttää yhden kanonisen Entityn",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Schema-esitys renderöi CW:n Entityn Property-rivit",
          "behavior_or_output": "Rakenna esitysruutu kanonisen Entity.id:n ja sen omistamien Propertyjen perusteella; näytä Propertyt riveinä ilman uusia kanonisia Entityjä.",
          "critical_constraints": "Row on johdettu visualisointi eikä uusi FILE tai itsenäinen Entity; saman Entityn näyttäminen eri projektiossa ei monista kanonista identiteettiä.",
          "acceptance_observation": "Schema-ruudun valinta normalisoituu oikeaan Entity.id:hen; Property-rivien luonti renderöintinä ei lisää Entityjä CW:hen.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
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
          "name": "Schema-rivin täsmällinen owner-scoped Property-target",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä valitsee Schema-esityksessä Property-rivin",
          "behavior_or_output": "Palauta Inspectorille kanoninen Property-osoite (entity_ref, property_ref) rivin omistavan Entityn kautta.",
          "critical_constraints": "Pelkkä Property.id ei riitä Cross-Entity-kontekstissa; rivi ei ole itsenäinen Property tai Entity eikä sen sijainti päätä semanttista osoitetta.",
          "acceptance_observation": "Kaksi Entityä, joilla on saman paikallisen ID:n Property, avaavat eri Inspector-kohteet oikealla ownerilla.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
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
          "name": "Schema VALUE on ei-kanoninen esityskohde",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä tarkastelee tai valitsee Property-rivin VALUE-aluetta",
          "behavior_or_output": "Tarjoa VALUE:n erillinen visuaalinen hit-target ja näytä tarvittaessa siihen liittyvä olemassa olevan Propertyn arvo tai esityskonteksti.",
          "critical_constraints": "VALUE-alue ei synnytä uutta kanonista Propertyä, Entityä eikä rinnakkaista state-tallenninta. Sen valinta ei automaattisesti muuta kanonisen Propertyn arvoa eikä suorita StateBindia.",
          "acceptance_observation": "VALUE-alue voidaan valita erikseen, mutta CW:n Propertyn sisältö säilyy eikä uusi Property synny.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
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
          "name": "Schema Property -rivin Relation-endpoint",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä aloittaa tai seuraa Relation-Linkin Schema Property -rivin ankkurista",
          "behavior_or_output": "Resolvoi Linkin visuaalinen row-kohde täsmällisesti sen omistavan Entityn Property-osoitteeseen; kanoninen Link Property säilyy oikean ownerin alla.",
          "critical_constraints": "Lähimmän Entity-keskipisteen tai row-geometrian perusteella ei vaihdeta Endpointin Entityä tai Propertyä. LinkType ja owner tulevat eksplisiittisestä CW:stä / soveltuvasta Rulesetistä.",
          "acceptance_observation": "Schema Property -riviin kytkeytyvä Link osoittaa (entity_ref, property_ref) -osoitteeseen eikä samannimiseen toisen Entityn Propertyyn.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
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
          "name": "Schema VALUE StateBind -esityskohteena",
          "scope": "deferred",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä valitsee StateBind-linkityksessä Schema-rivin VALUE-ankkurin",
          "behavior_or_output": "Erota visuaalinen VALUE-hit-target soveltuvan StateBind-Linkin kanonisesta endpointista, joka viittaa eksplisiittisesti omistavan Entityn Propertyyn.",
          "critical_constraints": "VALUE ei uusi kanoninen Property. Esitysankkurin siirto ei muuta Linkin endpoint-viitettä; StateBindin käytös määräytyy soveltuvasta LinkType/Ruleset-määrityksestä, eikä Structure suorita runtime-statea.",
          "acceptance_observation": "VALUE-ankkurin näyttö ja valinta kohdistuvat oikeaan Propertyyn ilman uutta kanonista VALUE-Propertyä tai simulaation käynnistymistä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          },
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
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
          "name": "Cross-Property Linkin yksi kanoninen lähde",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Schema-rivin Property-endpoint yhdistetään toisen projektion Property-/Entity-esitykseen",
          "behavior_or_output": "Näytä yksi omistajasidonnainen kanoninen Link Property useissa tarvittavissa renderöidyissä esityskiinnityksissä; geometria seuraa projektion ja rivin liikettä.",
          "critical_constraints": "Projektioraja ei luo toista Link Propertyä, eikä kahden omistajan Property.id:tä tulkita globaaliksi identiteetiksi. Johdettu viiva ei ole erillinen kanoninen suhde.",
          "acceptance_observation": "Schema-rivin ja muun projektion välinen Link näkyy oikeissa kohteissa; se on yksi kanoninen Link Property ja seuraa esitysgeometriaa.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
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
          "name": "Schema VALUE:n authoring-only-esitys ilman runtimea",
          "scope": "in_scope",
          "specification_status": "partial_locked_target_model_only",
          "trigger_or_input": "Käyttäjä avaa Schema VALUE -kohteen nykyisessä Structure-editorissa",
          "behavior_or_output": "Tarjoa olemassa olevan Propertyn ja VALUE-esityksen näyttö sekä kohdistus ilman runtime-State-tilan injektointia, suoritusta tai simulaation ajamista.",
          "critical_constraints": "Vanhan dc-temp-runtime-rajauksen read-only VALUE -käytös ei tarkoita uuden runtime-editorin tai ajurin toteuttamista. Jos kanonisen Property-arvon muokkaus on erikseen sallittu, se tapahtuu tavallisen Property-editorin eikä VALUE-simulaation kautta.",
          "acceptance_observation": "VALUE voidaan näyttää tai kohdistaa, mutta se ei aktivoi simulaatiota, lisää runtime-Entityjä tai muuta kanonista dataa pelkän tarkastelun vuoksi.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_SCHEMA_VISUAL_TARGET_RECONCILIATION",
            "basis": "ST-001–009, PP-003, LK-007/008, FL-004, BD-003",
            "documentary_record_retained": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_003_TO_ST_002",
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
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_002_TO_ST_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_003_TO_ST_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_002_TO_ST_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_011_TO_ST_005",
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
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_003_TO_ST_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_ST_002_TO_ST_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_021_TO_ST_008",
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
          "entity_ref": "#CTRCT:Structure:ST",
          "property_ref": "REQ_ST_008"
        },
        "properties": {}
      }
    }
  ]
}
