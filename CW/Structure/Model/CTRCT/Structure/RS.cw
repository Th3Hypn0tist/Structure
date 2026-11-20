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
          "name": "Muokkausintentti ja sitoutumaton esikatselu",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Kanonisen CW:n editointitoiminto käynnistyy ennen hyväksymisrajaa",
          "behavior_or_output": "Pidä ehdokasmuutos tai eleen esikatselu sitoutumattomana, kunnes käyttäjän hyväksymisraja ja kirjoitus-/revisioesiehdot täyttyvät.",
          "critical_constraints": "Ei CW-mutaatiota, CW-revisiota eikä uutta Undo/Redo-askelta vain keskeneräisestä intentistä. Esc/Cancel palauttaa esikatselun ilman kanonista muutosta. Tämä ei muuta ProjectionSpace-esitystilan erillistä omistajuutta.",
          "acceptance_observation": "Aloita Node-/Link-muokkaus ja peru ennen hyväksyntää: CW ja Undo-historia eivät muutu. Hyväksytty muutos kulkee erillisen commit-operaation kautta.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-004/013, RS-012, LK-025.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "Hyväksytyn CW-editointitoiminnon atominen commit",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Käyttäjä hyväksyy CW:lle kuuluvan muokkausoperaation",
          "behavior_or_output": "Tarkista kanoninen kohde, kirjoitusvaraus, lähteen identiteetti ja odotettu revisio. Onnistunut toiminto julkaisee yhden uuden CW-revision ja sama hyväksytty lähderevisio muodostaa kaikkien siihen liittyvien projektioiden kanonisen tietopohjan.",
          "critical_constraints": "Ei osittaista CW-kirjoitusta, ei toisen varaaman CW:n mutaatiota, ei vanhentuneen revision ylikirjoitusta. Jos muutos ei tule hyväksytyksi, CW pysyy entisellään. ProjectionSpace-tilamuutoksia ei pakoteta tähän CW-operaatioon.",
          "acceptance_observation": "Hyväksytty Node + Link -yhteisluonti tekee yhden CW-revision; saman lähteen projektiot käyttävät samaa hyväksyttyä revisionäkymää. Hylätty operaatio ei muuta CW:tä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-004/013, BD-012/013, RS-003/004/006, LK-005.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "CW-revision esiehto ja konfliktin ei-mutatoiva käsittely",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "CW-muokkausintentti ilmoittaa odottamansa lähderevision ja pyytää hyväksyntää",
          "behavior_or_output": "Vertaa intentin odottamaa revisionäkymää aktiivisen saman CW-lähteen hyväksyttyyn revisioon. Jos lähde tai revisio ei vastaa, hylkää vanhentunut intentti ilman CW-mutaatiota ja välitä konfliktin tieto käyttäjälle.",
          "critical_constraints": "Vanhentunutta intenttiä ei saa automaattisesti tulkita uuden revision päälle eikä käyttää toisen CW-lähteen kohteisiin. Ei hiljaista rebasea, rinnakkaista writer-polun ohitusta tai osittaista commitia.",
          "acceptance_observation": "Intentti alkaa CW A:n revisiolla N; ennen sen hyväksyntää hyväksytään uudempi revisio. Vanha intentti hylätään, CW pysyy uudemmassa revisiossa ja käyttäjä saa konfliktista tiedon.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-011/013, RS-005/007/011, LK-027.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "Moniosaisen CW-operaation yksi atominen revisio",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Hyväksytään useaan kanoniseen Entityyn, Propertyyn tai Linkkiin kohdistuva yksi muokkaustoiminto",
          "behavior_or_output": "Toteuta koko hyväksytty CW-operaatio yhtenä atomisena muutoksena tai hylkää koko ehdokas. Tämä koskee muun muassa uuden noden ja Linkin yhteisluontia sekä valittujen Entityjen ja incident Linkien yhteispoistoa.",
          "critical_constraints": "Ei puolittain muodostettuja Linkkejä, osittaisia Entity-poistoja, tilapäisesti roikkuvia viitteitä tai erillistä CW-committia jokaisesta valitusta osasta. Revision ja kirjoitusvarauksen esiehdot koskevat koko erää.",
          "acceptance_observation": "Monivalinnan vahvistetussa poistossa valitut Entityt ja niiden incident Linkit poistuvat yhtenä CW-revisiona. Jos yksi osa hylätään, koko operaatio jättää alkuperäisen CW-revision voimaan.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "RS-002/003, EN-007/008, LK-005/017, BA group.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "CW-editointivirheen ja revision konfliktin näkyvä palaute",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Kirjoitusvaraus, revision esiehto, kohdeviite tai atominen CW-operaatio hylätään",
          "behavior_or_output": "Näytä käyttäjälle ymmärrettävä syy operaation epäonnistumiseen ja pidä hyväksytty CW-revisio muuttumattomana.",
          "critical_constraints": "Ei hiljaista virheen korjaamista, kanonisen merkityksen arvaamista, uuden lähteen sekoittamista vanhaan eleeseen tai epäonnistuneen batchin osittaista julkaisua. Palautumisliittymän yksityiskohtia ei päätellä tästä käyttäytymisestä.",
          "acceptance_observation": "Vanhentuneen revision tai varatun CW:n muokkausyritys antaa käyttäjälle virheilmoituksen eikä muuta hyväksyttyä CW:tä; käyttäjä voi jatkaa nykyisestä lähde-/revisionäkymästä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "BD-012/013, FI-013, RS-003/004/007.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "Yhden hyväksytyn CW-revision jakaminen kaikille projektioille",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Aktiiviseen CW-lähteeseen julkaistaan hyväksytty revisio",
          "behavior_or_output": "Päivitä kaikki samaa CW-lähdettä käyttävät johdetut projektiot yhteisen lähdeidentiteetin ja hyväksytyn revision perusteella. Projektioiden esityskohtaiset asetukset pysyvät erillisinä ProjectionSpace-tiloina.",
          "critical_constraints": "Johdettu projektio ei ole uusi kanoninen CW-lähde, eikä renderöijäkohtainen välimuisti saa palauttaa vanhentunutta Entity/Property/Link-sisältöä. Yhdellä parentittomalla hierarkiaketjulla on edelleen yksi projektio.",
          "acceptance_observation": "Hyväksy muutokset yhdessä CW:n hierarkiaketjussa: saman lähteen muut näkyvät projektiot käyttävät samaa CW-revisiota, mutta niiden esityskohtaiset asetukset eivät vaihdu.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "BD-001, FI-004/013, PR-001/020/021, RS-007.",
            "original_record_retained_in_DOC": true
          }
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
          "name": "Vanhentuneen asynkronisen vastauksen estäminen",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "Myöhässä saapuva vastaus kuuluu aiempaan CW-lähteeseen tai vanhempaan revisioon kuin aktiivinen näkymä",
          "behavior_or_output": "Älä sovella vanhentuneen lähde-/revisionäkymän UI-takaisinkirjoitusta, joka korvaisi nykyisen hyväksytyn tilan tai valinnan.",
          "critical_constraints": "Myöhäinen vastaus ei saa palauttaa vanhaa CW:tä, vaihtaa aktiivista lähdettä takaisin, muuttaa eri CW:n valintaa tai synnyttää vanhentunutta editointikohdetta. Kanonista muutosta ei päätellä renderöijän UI-vastauksesta.",
          "acceptance_observation": "Lähde vaihtuu A → B tai revisio N → N+1 ennen A/N-vastauksen saapumista: UI pysyy B:n tai uudemman revision tilassa eikä käyttäjän nykyinen valinta peruunnu.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-011, RS-003/006/011, SE-017.",
            "original_record_retained_in_DOC": true
          }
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
          "critical_constraints": "Yksi yhteinen Undo/Redo-polku. Kanonisen Entity-poiston Undo palauttaa CW:n Entityt/Linkit sekä siihen liittyvän projektioroolien ja -listan muutoksen yhtenä askeleena. Q48: Undo ei saa luoda uusia scene-kopioita; roolit ja alkuperäinen näkyvä sijoittelu palautuvat johdonmukaisesti. Projektion projection-only poiston Undo palauttaa instanssin ilman kanonisen CW-datan muutosta. Q49: relinkissä automaattisen projektion purku sekä hierarkia-Linkin muutos perutaan yhdessä; Undo palauttaa parentittoman ketjun automaattisen projektiolistamerkinnän. Q50: parent-Linkin relinkin vaikutus aiemman ketjun ainoaan projektiojuureen ja projektiolistaan kuuluu samaan Undo/Redo-askeleeseen. Q52: Undo palauttaa projection-only Delete -toiminnon työtilassa; Open/Reload rekonstruoi projektiot CW:stä. Yhteinen Undo/Redo-historia on tämän istunnon ja aktiivisen lähderevision kontekstiin sidottu; onnistunut Reload tai lähdevaihto tyhjentää komennon Undo/Redo-historian. Jo kirjoitetut kanoniset CW-revisiot säilyvät CW:ssä.",
          "acceptance_observation": "Poista projektio vahvistuksen jälkeen: yksi Undo palauttaa projektion ja sen tilan ilman muutoksia kanonisiin Entityihin/Linkkeihin. Kanonisen Entity-poiston Undo kirjoittaa palauttavan muutoksen CW:hen. Monivalinnan root+muut Entityt vahvistettu poisto palautuu yhtenä Undo-askelena kanoniseen CW:hen. Undo root-Entityn kanonisesta poistosta palauttaa Entityt, Linkit sekä poiston yhteydessä muuttuneen projektioinstanssitilan. Onnistuneen Reloadin jälkeen vanhan revision Undo ei ole käytettävissä; ladatut CW-muutokset eivät katoa.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "current_release_2026_11_20": {
              "task": "C-07",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Safe history reset on successful source reload/switch",
              "rationale": "Prevent stale source-revision- or session-projection-bound Undo intents from mutating a newly loaded CW revision.",
              "scope": "One user-visible ordered history exists while the current editing session/source revision context remains valid.",
              "preserves": "Previously committed CW revisions are not undone by clearing undo history; persistent ProjectionSpace is unaffected.",
              "note": "This explicitly resolves a formerly unspecified boundary; it is an engineering policy for this release, not a quotation from historical handover.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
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
          "critical_constraints": "Yksi yhteinen Undo/Redo-käyttöpolku. Ei erillistä Saveä. Projektiokohtaisen tilan säilytysratkaisu jää myöhempään arkkitehtuurivaiheeseen; CW:n kanonista dataa ei kirjoiteta projektioinstanssin poistossa. Onnistunut Reload tai lähteen vaihto tyhjentää myös Redo-pinon; stale Redo ei saa kirjoittaa vanhan revision tai eri CW-lähteen kohteisiin.",
          "acceptance_observation": "Projektion poisto -> Undo palauttaa -> Redo poistaa uudelleen; CW:n Entityt/Linkit ja muut projektiot eivät muutu. Reloadin jälkeen ennen Reloadia perutun toiminnon Redo ei ole tarjolla.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "current_release_2026_11_20": {
              "task": "C-07",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Redo is invalidated together with Undo after a successful source reload/switch",
              "history_owner": "Shared session-level ordered action history; canonical replay still needs a fresh accepted CW revision.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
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
          "critical_constraints": "Yhteinen käyttäjähistoria ei tee ProjectionSpacesta CW:tä eikä pakota yhtä fyysistä revisiontallenninta. Projection-only Delete ei tuota pysyvää piilomerkintää; Reload rekonstruoi parentittomat ketjut (Q52). Onnistunut Reload/Open/lähdevaihto aloittaa uuden tyhjän istuntokohtaisen Undo/Redo-jakson. Fyysinen esitystilapersistenssi pysyy erillisenä ProjectionSpace-omistajuutena eikä ole tämän komento-historian pysyvä journal.",
          "acceptance_observation": "Projektioesityksen Remove → Undo palauttaa → Redo poistaa, kanoniset Entityt/Linkit säilyvät. Kanonisen muutoksen Undo muuttaa CW:tä. Molemmat näkyvät samassa käyttäjän historiassa. Epäonnistunut/keskeytetty Reload ei tyhjennä toimivaa historiaa; onnistunut Reload rekonstruoi session-projektiot ja nollaa molemmat historian suunnat ilman CW-mutaatiota.",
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
            "previous_wording_preserved_in_DOC_asset": true,
            "current_release_2026_11_20": {
              "task": "C-07",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "One visible undo timeline with separate state owners and explicit reset boundary",
              "timeline": "Ordered accepted actions within the active source's current session epoch; entries hold owner kind CW_REVISION or SESSION_PROJECTION, never a second canonical source.",
              "on_successful_reload_or_switch": "Invalidate pending uncommitted intents, discard stale history and Redo cursor, regenerate session projection membership from accepted CW; persistent user ProjectionSpace remains separately owned.",
              "on_failed_or_canceled_reload": "Keep active CW, current projections and history unchanged; no phantom undo step.",
              "cw_undo": "May create one new CW revision only through the normal single-writer, expected-revision, atomic commit path.",
              "session_undo": "Projection-only Remove/Undo/Redo modifies only session projection visibility; no lasting hidden-chain flag and no CW revision.",
              "physical_storage": "Ephemeral session action history; not a durable command log. Persistent ProjectionSpace choices remain handled by PR-019 and FI-009.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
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
          "name": "Vanhentuneiden editointieleiden sulkeminen CW-vaihdossa tai Reloadissa",
          "scope": "in_scope",
          "specification_status": "locked_revision_with_some_planned_history",
          "trigger_or_input": "CW-lähde vaihtuu, Reload valmistuu tai hyväksytty lähderevisio vanhentaa keskeneräisen eleen",
          "behavior_or_output": "Sulje tai mitätöi aiempaan lähteeseen/revisioon sidotut keskeneräiset Link-, rewire-, selection- ja drag-intentit, jotta niitä ei voi hyväksyä uuden revision päälle.",
          "critical_constraints": "Keskeneräisen eleen peruuntuminen ei julkaise CW-revisiota eikä Undo-askelta. Jo hyväksytyt muutokset säilyvät. NodeType-valinnan keskeytys ei luo erillistä Nodea tai Linkkiä.",
          "acceptance_observation": "Aloita Link-/Node-gesture CW A:ssa → Reload tai vaihda B:hen → vanhaa elettä ei voi saattaa commitiksi, ja uudet eleet alkavat nykyisestä lähde-/revisionäkymästä.",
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
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-006/007/011, RS-003, LK-025/027.",
            "original_record_retained_in_DOC": true
          }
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
    },
    {
      "id": "LINK_DEP_BD_012_TO_RS_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_003_TO_RS_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_008_TO_RS_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_009_TO_RS_010",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_009"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_009_TO_RS_013",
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
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_001_TO_RS_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_002_TO_RS_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_001_TO_RS_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_003_TO_RS_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_RS_005",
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
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_002_TO_RS_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_002_TO_RS_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_010_TO_RS_015",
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
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_015"
        },
        "properties": {}
      }
    }
  ]
}
