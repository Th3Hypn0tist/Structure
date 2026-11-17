{
  "id": "#CTRCT:Structure:RS",
  "name": "Editointitilat, revisiot ja toipuminen — Requirements contract",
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
          "#ABS:Structure:RS"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-001",
          "name": "Edit draft",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Avaa editori/muokkaa kenttää",
          "behavior_or_output": "Luo väliaikainen ehdokastila",
          "critical_constraints": "Ei suoraan semanttiseen CW:hen kesken eleen",
          "acceptance_observation": "Cancel ei jätä muutosta",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-002",
          "name": "Commit accepted",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Hyväksy muokkaus",
          "behavior_or_output": "Store tuottaa hyväksytyn snapshotin",
          "critical_constraints": "Yksi kanoninen write-back",
          "acceptance_observation": "Kaikki projektiot päivittyvät",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-003",
          "name": "Revision precondition",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Muutos alkaa revision N",
          "behavior_or_output": "Tarkista ettei nykyinen muuttunut",
          "critical_constraints": "Vanha intent ei saa yliajaa uutta",
          "acceptance_observation": "Conflict tuottaa ei-mutatoivan virheen",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-004",
          "name": "Atominen batch commit",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Monitoiminnon hyväksyntä",
          "behavior_or_output": "Joko koko erä tai ei mitään",
          "critical_constraints": "Ei puolikkaita Linkejä",
          "acceptance_observation": "Epäonnistuminen säilyttää entisen CW:n",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-005",
          "name": "Error + conflict feedback",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Palvelin/Store hylkää",
          "behavior_or_output": "Näytä käyttäjälle ymmärrettävä selite",
          "critical_constraints": "Ei hiljaista datan korjausta",
          "acceptance_observation": "Käyttäjä pystyy jatkamaan oikeasta tilasta",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-006",
          "name": "Accepted snapshot broadcast",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Store muuttuu",
          "behavior_or_output": "Projektiot saavat saman dokumentti/revision-parin",
          "critical_constraints": "Ei vanhoja latestSelection-välimuisteja",
          "acceptance_observation": "Molemmat näkymät sama revision",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-007",
          "name": "Stale response protection",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Myöhässä API response",
          "behavior_or_output": "Ohita vanhentuneen version UI-writeback",
          "critical_constraints": "Ei jälkikäteen palautuva vanha CW",
          "acceptance_observation": "Uudempi muutos säilyy",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-008",
          "name": "Undo",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q48",
          "trigger_or_input": "Käyttäjä peruu hyväksytyn muokkauksen",
          "behavior_or_output": "Undo peruu viimeisimmän hyväksytyn toiminnon yhteisestä historiasta. Kanonisen CW-muutoksen peruminen kirjoittaa uuden CW-revision suoraan symboliin; projektioinstanssin poiston peruminen palauttaa projektion mutta ei muuta CW:n Entity- tai Link-sisältöä.",
          "critical_constraints": "Yksi yhteinen Undo/Redo-polku. Kanonisen Entity-poiston Undo palauttaa CW:n Entityt/Linkit sekä siihen liittyvän projektioroolien ja -listan muutoksen yhtenä askeleena. Q48: Undo ei saa luoda uusia scene-kopioita; roolit ja alkuperäinen näkyvä sijoittelu palautuvat johdonmukaisesti. Projektion projection-only poiston Undo palauttaa instanssin ilman kanonisen CW-datan muutosta. Q49: relinkissä automaattisen projektion purku sekä hierarkia-Linkin muutos perutaan yhdessä; Undo palauttaa parentittoman ketjun automaattisen projektiolistamerkinnän. Q50: parent-Linkin relinkin vaikutus aiemman ketjun ainoaan projektiojuureen ja projektiolistaan kuuluu samaan Undo/Redo-askeleeseen. Q52: Undo palauttaa projection-only Delete -toiminnon työtilassa; Open/Reload rekonstruoi projektiot CW:stä. Undo-historian säilymistä Reloadin yli ei ole määritelty.",
          "acceptance_observation": "Poista projektio vahvistuksen jälkeen: yksi Undo palauttaa projektion ja sen tilan ilman muutoksia kanonisiin Entityihin/Linkkeihin. Kanonisen Entity-poiston Undo kirjoittaa palauttavan muutoksen CW:hen. Monivalinnan root+muut Entityt vahvistettu poisto palautuu yhtenä Undo-askelena kanoniseen CW:hen. Undo root-Entityn kanonisesta poistosta palauttaa Entityt, Linkit sekä poiston yhteydessä muuttuneen projektioinstanssitilan.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_node_drag_single_commit_relative_position",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 13 nykyisessä keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Q52: Undo palauttaa projection-only Delete -toiminnon työtilassa; Open/Reload rekonstruoi projektiot CW:stä. Undo-historian säilymistä Reloadin yli ei ole määritelty.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-009",
          "name": "Redo",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_16_q45_with_q44_exception",
          "trigger_or_input": "Käyttäjä uusii perutun muokkauksen",
          "behavior_or_output": "Redo toteuttaa uudelleen viimeksi perutun toiminnon samasta historiasta. CW-muutokset kirjoitetaan symboliin; projektioinstanssin poiston Redo poistaa kyseisen instanssin muuttamatta CW:n Entity-/Link-sisältöä.",
          "critical_constraints": "Yksi yhteinen Undo/Redo-käyttöpolku. Ei erillistä Saveä. Projektiokohtaisen tilan säilytysratkaisu jää myöhempään arkkitehtuurivaiheeseen; CW:n kanonista dataa ei kirjoiteta projektioinstanssin poistossa.",
          "acceptance_observation": "Projektion poisto -> Undo palauttaa -> Redo poistaa uudelleen; CW:n Entityt/Linkit ja muut projektiot eivät muutu.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-010",
          "name": "Yksi käyttäjälle näkyvä Undo/Redo-historia erillisille tilaomistajille",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_16_q45_unified_history_storage_open",
          "trigger_or_input": "Käyttäjä peruu tai uusii hyväksytyn toiminnon",
          "behavior_or_output": "Kanoniset CW-muutokset ja projektioinstanssin elinkaaritoimet näkyvät yhdessä Undo/Redo-käyttöhistoriassa. CW-muutoksen Undo/Redo kirjoittaa uuden CW-revision; projection-only Delete/Undo/Redo muuttaa Session-esitystä ilman kanonista Entity/Link-muutosta.",
          "critical_constraints": "Yhteinen käyttäjähistoria ei tee ProjectionSpacesta CW:tä eikä pakota yhtä fyysistä revisiontallenninta. Projection-only Delete ei tuota pysyvää piilomerkintää; Reload rekonstruoi parentittomat ketjut (Q52). Undo-historian Reloadin yli säilymistä tai fyysistä revision skeemaa ei tässä päätetä.",
          "acceptance_observation": "Projektioesityksen Remove → Undo palauttaa → Redo poistaa, kanoniset Entityt/Linkit säilyvät. Kanonisen muutoksen Undo muuttaa CW:tä. Molemmat näkyvät samassa käyttäjän historiassa.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Q52: yhteinen Undo/Redo kattaa myös projection-only Deleten. Projektion pysyvää piilomerkintää ei kirjoiteta; Reload rekonstruoi projektiot. Undo-historian elinkaari Reloadissa jätetään toteutusmäärittelyyn.",
          "dc_temp_audit_disposition": "architectural_conflict_pending",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-010"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "Q44–Q52 unified history; 17.11 ProjectionSpace correction",
            "doc_evidence_ref": "#DOC:Structure:RS/RS-010",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-011",
          "name": "Vanhentuneen gesture reset",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Snapshot/reload",
          "behavior_or_output": "Sulje keskeneräiset link/select dragit",
          "critical_constraints": "Stale source_revision estää kirjoittamisen",
          "acceptance_observation": "Ei kummitustoimintoja",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-012",
          "name": "Hyväksytyn CW Node Drag -muutoksen commit ja keskeytetyn previewn hylkäys",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_drag_escape_cancel",
          "trigger_or_input": "Raahaa kanonista nodea, hyväksy Dropilla tai peru Escillä",
          "behavior_or_output": "Drag päivittää esikatselua; hyväksytty Drop tekee yhden CW-commitin raahatun noden parent-relative Transformille. Esc peruu previewn ilman CW-kirjoitusta.",
          "critical_constraints": "Ei committeja drag-välipisteistä eikä jälkeläisten paikallisten Transformien massamuutoksia. Esc ei lisää CW-revisiota eikä Undo/Redo-kohdetta. Hyväksytty Drop kuuluu yhteen Undo-kokonaisuuteen. ProjectionSpacen omia muutoksia ei yleisesti käsitellä CW-committeina.",
          "acceptance_observation": "Esc palauttaa alkuperäisen sijainnin ilman CW-revisiota tai Undo-askelta. Drop päivittää raahatun noden Transformin yhdellä CW-commitilla ja on kumottavissa yhdellä Undolla.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_node_drag_single_commit_relative_position",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 13 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_drag_escape_cancel",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 16 nykyisessä keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-012"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-02_D-04",
            "status": "DRAFT_RECONCILED_WITH_CURRENT_USER_DECISIONS",
            "source": "2026-11-17 ProjectionSpace correction / Q13 Q16",
            "remark": "Not every projection/workspace write goes to CW; Esc drag creates no revision or undo step, accepted Drop is one canonical commit for authored transform.",
            "prior_wording_retained_in_doc_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-013",
          "name": "Käyttäjän ProjectionSpace-tilan palautus ilman CW-mutaatiota",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Avaa CW ja palauta käyttäjän tallennettu ProjectionSpace",
          "behavior_or_output": "Palauta käyttäjän tallennettu yhteisen scenen näkymätila, kamera, topologia, näkyvyys ja asetteluasetukset ProjectionSpace-omistajuuden mukaisesti. Parentittomien ketjujen projektiokattavuus rekonstruoidaan CW:stä, ja vanhat 2D StructureTree -esitykset normalisoidaan 3D-only-rajoitukseen.",
          "critical_constraints": "Normaali palautus ei kirjoita CW:n Entity/Link-semanttiikkaa. ProjectionSpacea ei korvata renderer-kohtaisella tallentimella. Sessionin väliaikainen projection-only poisto ei jää pysyväksi piilomerkinnäksi.",
          "acceptance_observation": "Palautettu näkymä vastaa käyttäjän säilytettyä tilaa soveltuvin osin, ja CW:n Entity/Link-diff on tyhjä. Parentittomien ketjujen projektiot ovat jälleen käytettävissä.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-013"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "Q52 Reload behavior; Core PROJECTIONSPACE_KEY/SCENE_CARDINALITY",
            "doc_evidence_ref": "#DOC:Structure:RS/RS-013",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-014",
          "name": "Yksi ProjectionSpace-omistaja ilman renderöijäkohtaisia pysyviä kopioita",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "ProjectionSpace-esitystilan kirjoitus tai palautus S3D-/WebSVG-/muusta näkymästä",
          "behavior_or_output": "Käsittele hyväksytty projektiotila yhden käyttäjän ProjectionSpace-omistajan kautta; renderöijät ja johdetut projektiot eivät ylläpidä omaa pysyvää kilpailevaa esitystotuutta.",
          "critical_constraints": "CW säilyy ainoana kanonisena semanttisen mallin omistajana. ProjectionSpace on erillinen käyttäjän esitystilan omistaja. Näiden revisionumeroita tai fyysisiä storeja ei oleteta samoiksi.",
          "acceptance_observation": "Saman ProjectionSpace-tilan S3D- ja WebSVG-esitykset saavat yhtenäisen asettelun; CW:n kanoninen Entity/Link-sisältö ei muutu pelkän esitystilan päivityksestä.",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-014"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "17.11 ProjectionSpace correction; Core PROJECTIONSPACE_KEY",
            "doc_evidence_ref": "#DOC:Structure:RS/RS-014",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_RS_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "RS-015",
          "name": "Deterministinen tallennus",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Samasta CW:stä tallennetaan useasti",
          "behavior_or_output": "Vastaava semanttinen paketti",
          "critical_constraints": "Paketissa olevaa opaque assettia ei kadoteta",
          "acceptance_observation": "Ominaisuudet säilyvät roundtripissä",
          "functional_owner": "EditorStore + History + RevisionCoordinator",
          "ui_location": "Kaikki authoring-kontekstit + File/Source",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/4"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/1"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/revision_sync"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage/open_save"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:RS",
            "clause_id": "RS-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
