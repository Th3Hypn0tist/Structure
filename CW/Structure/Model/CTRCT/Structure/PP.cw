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
          "name": "Propertyn omistajasidonnainen muokkaus",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspectorissa hyväksytään yksittäisen kanonisen Propertyn muutos",
          "behavior_or_output": "Kohdista muutos täsmällisesti osoitteeseen (entity_ref, property_ref) ja päivitä vain kyseisen omistavan Entityn Propertyn soveltuvan Rulesetin sallimat tiedot yhdessä CW-revisiossa.",
          "critical_constraints": "Property.id on vain owner-local. Eri Entityn samanniminen Property ei ole sama kohde. Ei implisiittistä Link-, Event- tai Function-semanttiikan uudelleenkirjoitusta, eikä UI:n näyttöarvo päätä kanonista tyyppiä.",
          "acceptance_observation": "Muuta A:n Property P: B:n samanniminen Property P pysyy ennallaan, ja hyväksytty A:n muutos löytyy oikeasta Entitystä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Propertyn nimen ja paikallisen ID:n erottaminen",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspectorissa muokataan Propertyn näkyvää nimeä tai sen eksplisiittisesti muutettavaa tunnistetta",
          "behavior_or_output": "Näkyvän nimen muokkaus päivittää vain sallitun nimikentän. Jos paikallisen Property.id:n muuttaminen on soveltuvan sopimuksen mukaan sallittu, suorita tunnisteen vaihto ja kaikki siihen kohdistuvat kanoniset owner-scoped viitteiden päivitykset yhtenä CW-operaationa.",
          "critical_constraints": "Property.id:n vaihtaminen ei ole sama asia kuin labelin editointi. Uusi tunniste ei saa törmätä saman Entityn toiseen Property.id:hen. Cross-Entity-viitteitä ei ratkaista model-wide Property.id -haulla; epäselvä viite estää hyväksynnän. Linkien endpoint-semanttiikka ei saa muuttua sattumalta.",
          "acceptance_observation": "Nimen muutos ei katkaise viitteitä; eksplisiittisen ID-muutoksen jälkeen oikeat viitteet kohdistuvat edelleen samaan Propertyyn tai koko muutos hylätään.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Propertyn kanoninen poisto ja viiterajojen käsittely",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Property context → Delete hyväksytään täsmälliselle (owner Entity, Property) -osoitteelle",
          "behavior_or_output": "Poista vain valittu kanoninen Property ja käsittele siihen kohdistuvat tai siitä riippuvat viitteet soveltuvien Ruleset-sääntöjen ja eksplisiittisen operaatiopäätöksen mukaisesti atomisesti.",
          "critical_constraints": "Ei pelkän renderöidyn rivin poistoa eikä samaa paikallista ID:tä käyttävien muiden Entityjen Propertyjen poistamista. Roikkuvia kanonisia viitteitä ei saa jättää huomaamatta; ellei kaikkien vaadittujen viitteiden käsittelyä voida ratkaista, poisto ei tuota CW-muutosta.",
          "acceptance_observation": "Poista A:n P: B:n P säilyy. Operaation jälkeen mikään hyväksytty kanoninen viite ei osoita poistettuun Propertyyn; mahdoton viitesovitus hylkää koko poiston.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Propertyjen atominen erämuokkaus",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Useita eksplisiittisiä Property-osoitteita valitaan samaan muokkausoperaatioon",
          "behavior_or_output": "Kohdista muutos jokaiseen täsmälliseen (entity_ref, property_ref) -pariin ja julkaise kaikki sallitut muutokset yhtenä CW-revisiona.",
          "critical_constraints": "Ei globaalia Property.id-hakua eikä eri ownerien samannimisten Propertyjen sekoittamista. Soveltuvien Ruleset-, lähderevisio- ja kirjoitusvarausesiehtojen pitää täyttyä kaikille kohteille; muuten koko erä hylätään.",
          "acceptance_observation": "A:P ja B:P ovat erillisiä kohteita; molempien hyväksytty päivitys syntyy yhdessä revisiossa. Virheellinen toinen kohde ei aiheuta ensimmäisen osittaista päivitystä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Event on eksplisiittinen omistajasidonnainen Property",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Inspector tai Event-lista näyttää Entityn ulkoisesti laukaistavat Event-Propertyt",
          "behavior_or_output": "Näytä vain eksplisiittiset Event-tyyppiset Propertyt niiden omistavan Entityn alla. Function/method säilyy Function Propertynä; Eventin syy-, käsittelijä- ja seurausehdot ilmaistaan soveltuvilla eksplisiittisillä kanonisilla Link Propertyillä.",
          "critical_constraints": "Kaikkia Functioneita ei promotoida Eventeiksi, eikä Event ole uusi FILE-Entity tai itsenäinen kanoninen Node. Eventin kohdetta tai käynnistyssemantiikkaa ei päätellä sen sijainnista, muodosta tai visuaalisesta socketista. Structure ei suorita tapahtumaketjua tässä työvaiheessa.",
          "acceptance_observation": "Function Property ei ilmesty Event-listaan ilman eksplisiittistä Event Propertyä; Eventiin liittyvät kanoniset viitteet pysyvät omistajasidonnaisina.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Eventin eksplisiittisen kohdeviitteen näyttäminen ja muokkaus",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Käyttäjä tarkastelee tai hyväksyy Eventin target-/handler-/effect-kytkennän",
          "behavior_or_output": "Näytä Eventiin liittyvät eksplisiittiset kanoniset Link Propertyt ja mahdollista niiden muokkaus vain soveltuvien Link Rulesetien sallimalla tavalla, täsmällisin Entity-/Property-osoittein.",
          "critical_constraints": "Eventin kohde on eksplisiittisesti mallinnettu: ei automaattista päätelmää viivan suunnasta, läheisestä Functionista tai UI-geometriasta. Handler-, Effect- ja condition-kytkennät eivät ole sama suhde. Eventillä ei ole erillistä rinnakkaista sisäistä target-rekisteriä kanonisten Linkkien lisäksi.",
          "acceptance_observation": "Eventin hyväksytty kytkentä osoittaa oikeaan kanoniseen kohteeseen; muu samanniminen Function/Event eri Entityssä ei saa targetia vahingossa.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Event–Effect-kausaliteetin johdettu visualisointi",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Käyttäjä avaa Eventin syy-, käsittelijä- ja vaikutussuhteiden näkymän",
          "behavior_or_output": "Visualisoi olemassa olevat eksplisiittiset kausaali-Linkit Eventin, Functionin, Effectin ja kohteiden välillä säilyttäen niiden kanoniset roolit ja suunnat. Näkymä voi tiivistää rakennetta mutta ei luoda korvaavaa semanttista oikopolkua.",
          "critical_constraints": "Event on Property, Effect on Property ja Function on Property. Event→Effect→effect_target ei ole sama kanoninen Link kuin Event→target; Function→Event→handler-rajat eivät häviä visualisoinnin vuoksi. Tässä ei rakenneta tapahtumien suorituspolkua.",
          "acceptance_observation": "Event→Effect→Data/Entity näkyy jäljitettävänä Link-ketjuna ja vastaavat omistavat Propertyt säilyvät CW:ssä muuttumattomina visualisoinnin aikana.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Event Propertyn poistaminen oikealta omistajalta",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Event-context → Delete täsmälliselle Event Propertylle",
          "behavior_or_output": "Poista eksplisiittisesti valittu Event Property oikean Entityn alta ja käsittele siihen viittaavat kanoniset Linkit atomisesti soveltuvan viitesäännöstön mukaisesti.",
          "critical_constraints": "Saman niminen Event toisella Entityllä säilyy. Ei pelkkää event-socketin poistoa eikä sen perusteella automaattista Function Propertyn poistoa. Eventin kausaaliviitteitä ei saa jättää roikkumaan.",
          "acceptance_observation": "Poista A:n Event E: A:n Event poistuu, siihen liittyvät viitteet käsitellään eikä B:n samanniminen Event tai A:n erillinen Function poistu.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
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
          "name": "Propertyn owner-declarerin eksplisiittinen vaihto",
          "scope": "in_scope",
          "specification_status": "mixed_source_bound_and_historical",
          "trigger_or_input": "Käyttäjä pyytää soveltuvan Rulesetin sallimaa Propertyn omistuksen vaihtoa",
          "behavior_or_output": "Käsittele omistuksen muutos erillisenä eksplisiittisesti hyväksyttävänä semanttisena operaationa, jossa Propertyn uusi (owner_entity_ref, property_ref) -osoite ja tarvittavat viitteet määritellään täsmällisesti.",
          "critical_constraints": "Yhdellä Propertyllä on yksi kanoninen omistava Entity. Endpointin rewirointi, Entityn visuaalinen siirtäminen tai Linkin direction ei vaihda Propertyn owneria. Uuden ownerin paikallinen ID-törmäys ja viitteet on ratkaistava ennen atomista committia; ei implisiittistä multiple-owner-tilaa.",
          "acceptance_observation": "Omistuksen hyväksytyn muutoksen jälkeen Property esiintyy vain uuden ownerin alla, täsmälliset viitteet toimivat, ja epäselvä osoitetörmäys hylkää muutoksen kokonaan.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_PINNED_CCF_DR_AND_EXISTING_REQUIREMENTS",
            "basis": "CCF 2.5.0 / DR 4.4.0-reference; PP/EN/LK/HG; nonnormative review",
            "historical_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_003_TO_PP_016",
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
          "entity_ref": "#CTRCT:Structure:PP",
          "property_ref": "REQ_PP_016"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_PP_016",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:PP",
          "property_ref": "REQ_PP_016"
        },
        "properties": {}
      }
    }
  ]
}
