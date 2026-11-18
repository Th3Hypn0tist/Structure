{
  "id": "#CTRCT:Structure:BA",
  "name": "Monivalinta ja erätoiminnot — Requirements contract",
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
          "#ABS:Structure:BA"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-001",
          "name": "Multi-select modifier",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Shift/Ctrl + click",
          "behavior_or_output": "Päivitä valittujen canonical viitteiden joukko",
          "critical_constraints": "Esiintymät eivät tee duplicaatteja",
          "acceptance_observation": "Useita yksilöllisiä kohteita valittuna",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-002",
          "name": "Box selection",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Vedä valintakehys",
          "behavior_or_output": "Valitse alueen näkyvät kohteet",
          "critical_constraints": "2D/3D geometriat oma hit-test, yhteinen selection",
          "acceptance_observation": "Oikeat ID:t valitaan",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-003",
          "name": "Valintajoukon Delete ja projektiojuuren vahvistusraja",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q48",
          "trigger_or_input": "Usean kanonisen Entityn valinta ja Delete; aktiivisen tarkastelujuuren mukanaolo valinnassa",
          "behavior_or_output": "Poista kaikki valitut kanoniset Entityt sekä niiden incident Linkien unioni yhtenä CW-muutoksena. Jos valintajoukkoon kuuluu aktiivisen projektion tarkastelujuuri, pyydä ennen kanonista poistoa vahvistus. Muutoin tavallinen monivalinnan Delete suoritetaan ilman erillistä vahvistusta.",
          "critical_constraints": "Yhden aktiivisen tarkastelujuuren Delete käsitellään PR-002:n projection-only-poistona, ei tämän monivalinnan kanonisena poistona. Valitsemattomat jälkeläiset säilyvät; parentittomat ketjut saavat yhden projektiojuuren samaan sceneen. Ei useita CW-committeja, tuplana poistettuja Linkkejä, uusiin sijainteihin projisoituja näkyviä ketjuja tai samaa ketjua esittäviä rinnakkaisprojektioita.",
          "acceptance_observation": "Kaksi muuta Entityä → yksi atominen CW-poisto ilman root-vahvistusta. Root + muu Entity → Confirm poistaa koko valintajoukon ja incident Linkit yhdessä revisiossa; Cancel ei muuta mitään. Irtoketjut jäävät paikoilleen ja löytyvät projektiolistasta; yksi Undo palauttaa kokonaisuuden.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-003"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "BA-003, EN-007/008, PR-001/002, RS-004/008, Q46–Q52",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-004",
          "name": "Batch Link creation: owner-scoped ja atominen hyväksyntä",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Käyttäjä valitsee useita Link-lähteitä/kohteita ja hyväksyy yhden eräoperaation",
          "behavior_or_output": "Muodosta jokaiselle erän Linkille oma täsmällinen omistava Entity, paikallinen Property-tunniste, Link Ruleset sekä kanoniset endpointit. Hyväksy kaikki Link Propertyt yhtenä CW-revisiona tai hylkää koko erä muuttamatta CW:tä.",
          "critical_constraints": "Ei ownerin arvausta Linkin viivan suunnasta eikä parent_ref/child_ref-kentistä. Ei rinnakkaisia Link Property -kopioita eri projektioihin. Required-link-sidonta ratkaistaan HG-006–008-määrittelyiden mukaan ennen yhteistä hyväksyntää: ei automaattisesti sattumanvaraista valintaa useista yhteensopivista sloteista. Vanhentunut lähderevisio estää koko erän commitin.",
          "acceptance_observation": "Erä, jossa on kolme hyväksyttyä Linkkiä, tuottaa yhden CW-commitin ja täsmälleen kolme owner-scoped Propertyä. Yhden Linkin virheellinen endpoint tai monitulkintainen vaadittu sidonta ilman käyttäjän valintaa hylkää koko erän ilman osittaista muutosta.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-004"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "BA-004, LK-011/017/019/020, HG-006–008, RS-003/004",
            "previous_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-005",
          "name": "Batch Dependency replacement: kanoninen suunta ja atomisuus",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Valituille riippuvuus-Linkeille annetaan eksplisiittinen uusi riippuvuuskohde",
          "behavior_or_output": "Määritä jokaisen valitun dependency-Linkin muutettava endpoint tai eksplisiittinen suhde sen soveltuvan Rulesetin perusteella ja hyväksy koko uudelleenkohdistus yhtenä atomisena CW-muutoksena.",
          "critical_constraints": "Kanoninen dependency-provider → consumer -suunta ei muutu renderöintiviivan, eleen tai valinnan suunnan perusteella. Link Propertyn owner ei vaihdu hiljaisesti endpointin muuttuessa; valintajoukon ulkopuoliset Linkit säilyvät. Vain täsmällisesti ratkaistut required-link-bindingit kelpaavat; epäonnistunut erän osa estää koko commitin.",
          "acceptance_observation": "N valitun riippuvuuden hyväksytty uudelleenkohdistus tuottaa yhden revision ja tarkoitetut Link-muutokset. Virheellinen yksittäinen dependency-suhde ei jätä muita muutoksia CW:hen.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-005"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "BA-005, LK-009–011/018, RS-004, HG-006–008",
            "previous_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-006",
          "name": "Batch Property update: täsmälliset omistajasidonnaiset osoitteet",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Käyttäjä valitsee useiden Entityjen yhden tai useamman Propertyn ja hyväksyy yhteisen kenttämuutoksen",
          "behavior_or_output": "Kohdista kunkin Propertyn muutos täsmällisesti pariin (owner_entity_ref, property_ref). Hyväksy kaikki soveltuvat muutokset yhtenä CW-operaationa vain, jos jokaisen kohteen tyyppi-, Ruleset-, omistaja- ja revisioesiehdot täyttyvät.",
          "critical_constraints": "Property.id ei ole globaali identiteetti. Eri Entityjen samannimisiä Propertyjä ei yhdistetä, käsitellä väärällä ownerilla tai päivitetä pelkällä property_refillä. Ei hiljaisia osittaisia muutoksia, canonical Property-identiteetin muutoksia tai kirjoitusvarauksen ohitusta.",
          "acceptance_observation": "Kahden Entityn samalla paikallisella Property ID:llä varustetut Propertyt päivitetään vain täsmällisillä Entity-osoitteilla. Jos yksi valittu kohde on virheellinen, koko erä hylätään eikä kumpikaan muutu.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-006"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "BA-006, BD-003, PP owner-local Property, CCF property_address_model, RS-004",
            "previous_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-007",
          "name": "Merge-joukon esikatselu ja omistajasidonnainen konfliktikartta",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Useita kanonisia Entityjä valitaan Merge-toimintoon",
          "behavior_or_output": "Näytä valintajoukon Entityt, eksplisiittisesti valittava survivor ja ennen hyväksyntää muodostettava union/konflikti-erittely. Erittely kattaa owner-scoped Propertyt, Link- ja Event-sisällöt, endpointit, required-link-bindingit sekä canonical referenssien uudelleenkohdistuksen.",
          "critical_constraints": "Identtiset Link/Event-sisällöt eivät yksin ole konfliktit, mutta mahdollisia identtisten Propertyjen osoite- ja omistusvaikutuksia ei saa hävittää hiljaisesti. Eroava Event, Link, Property-tunniste- tai Required Link -sidonta pitää ratkaista eksplisiittisesti. Esikatselu ei muuta CW:tä eikä muuta read-only == -identity collapsea semanttiseksi Mergeksi.",
          "acceptance_observation": "Valitse A, B ja C: käyttäjä näkee valitun survivorin, yhteensopivat Propertyt, todelliset identiteetti-/semantiikkaristiriidat ja muutettavat viitteet ennen kuin CW:hen tehdään yhtään kirjoitusta.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-007"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "BA-007/008, EN-010/011, HG-015/016/017, CCF owner-scoped references.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-008",
          "name": "Collapse Selected",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Valittu joukko + ==",
          "behavior_or_output": "Valittujen identtisten occurrence-esitysten ==-yhdistäminen vain näkymässä.",
          "critical_constraints": "Read-only ==-yhdistelmään ei voi kohdistaa muokkauksia. Yhdistäminen ei muuta CW-identiteettiä eikä luo rinnakkaista projektioinstanssia.",
          "acceptance_observation": "Yhdistäminen ei tuota CW-diffiä, ja ==-kohteeseen kohdistuva muokkaus estetään.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-009",
          "name": "Valittujen Link Propertyjen atominen poisto",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "Valitse useita yksittäisiä kanonisia Link Propertyjä ja hyväksy Delete",
          "behavior_or_output": "Poista täsmällisesti valittujen Link Property -osoitteiden joukko yhden CW-revision kautta. Mikäli poistettava Link on hierarkiaa määräävä parent-Link, muodosta irrotetulle parentittomalle ketjulle johdettu projektiojuurirooli ja sen projektiolistamerkintä hyväksytyn muutoksen seurauksena.",
          "critical_constraints": "Aggregate edge tai visuaalisesti päällekkäinen viiva ei ole uusi kanoninen Link. Ei muiden Linkien, Entityjen tai rinnakkaisten projektiokopioiden poistoa. Sama Property-osoite poistetaan vain kerran; koko erä on atominen ja Undo palauttaa Linkit sekä tarvittavat projektioroolit yhtenä kokonaisuutena.",
          "acceptance_observation": "Kolmen omistajasidonnaisen Linkin valinta ja Delete poistaa vain nuo kolme kanonista Propertyä yhdessä CW-commitissa; hierarchy-Linkin irtoaminen synnyttää yhden uuden projektiojuuren oikeaan ketjuun ilman Entity-kopiota. Undo palauttaa yhdellä askeleella.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-009"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "BA-009, LK-011/012, PR-001, RS-004/008",
            "previous_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BA_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BA-010",
          "name": "Valintajoukon revision ja lähteen mukainen käsittely",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_feature_concept",
          "trigger_or_input": "CW:n Reload, Source-vaihto, revision päivitys tai projektiokohtaisen näkymän vaihto",
          "behavior_or_output": "Sovita valintajoukon kanoniset Entity- ja owner-scoped Property-/Link-osoitteet nykyiseen CW-lähteeseen ja sen hyväksyttyyn revisioon; poista valinnasta viitteet, joiden kanoninen kohde ei enää ole nykyisessä lähteessä.",
          "critical_constraints": "Selection on käyttöliittymän esitystila, ei kanoninen CW-Property. Valinta ei saa viitata vanhan lähteen poistettuun tai uudelleenosoitettuun Propertyyn eikä muuttaa Identity Collapse == -esitystä muokattavaksi. Näkymä-occurrencejen monistuminen ei monista valinnan kanonista identiteettiä.",
          "acceptance_observation": "Valitse vanhasta CW:stä Link, vaihda lähde tai Reload poiston jälkeen: valinta ei kohdistu väärään uuteen Propertyyn. Identtisen Entityn usea occurrence tuottaa vain yhden kanonisen valintakohteen.",
          "functional_owner": "SelectionCommands + EditorCommands",
          "ui_location": "Selection context + Inspector bulk",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/5"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/multiselect"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BA",
            "clause_id": "BA-010"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "BA-001/010, BD-003, SC-012, RS-006/007, FI-011",
            "previous_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LK_017_TO_BA_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LK",
          "property_ref": "REQ_LK_017"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:BA",
          "property_ref": "REQ_BA_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_BA_004",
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
          "entity_ref": "#CTRCT:Structure:BA",
          "property_ref": "REQ_BA_004"
        },
        "properties": {}
      }
    }
  ]
}
