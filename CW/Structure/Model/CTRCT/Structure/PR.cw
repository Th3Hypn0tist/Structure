{
  "id": "#CTRCT:Structure:PR",
  "name": "Projektioinstanssien elinkaari — Requirements contract",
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
          "#ABS:Structure:PR"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-001",
          "name": "Hierarkiaketjun projektiojuuri (yksi projektio per ketju)",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q50",
          "trigger_or_input": "Avaa CW / muodosta hierarkiaketju / irrota parent-Link / projektiolistasta valinta",
          "behavior_or_output": "Jokaisella erillisellä hierarkiaketjulla on yksi projektio. Parentittoman ketjun ylin olemassa oleva node toimii projektiojuurena ja merkitään projektiolistaan. Parent-Linkin poisto voi muodostaa uusia ketjuja, mutta ne säilyvät samalla canvaksella ja alkuperäisillä paikoillaan; mitään rinnakkaista ketjukopiota ei piirretä. Uusi parent-Link yhdistää ketjun kohdeparentin projektioon ja poistaa vanhan ketjun projektiomerkinnän.",
          "critical_constraints": "Instanssin ID ei ole uusi Entity-ID. Projektiojuuri ei tee Entitystä kanonista #-rootia, muuta tunnistetta tai lisää Entity/Link-sisältöä. Q48: valmiiksi näkyviä ketjuja ei sijoitella uudelleen, kopioida eikä luoda toisena visuaalisena toteutuksena. Invariantti: yhdelläkään näkyvällä nodelle ei saa jäädä hierarkiaa ilman projektion lähtöpistettä. Relink ei kopioi nodeja eikä nimeä automaattisesti #-alkuisiksi. Q50: yksi projektio per hierarkiaketju. Erillisiä saman ketjun projisointikopioita ei luoda. Projektion näyttötavan tai juurinavigoinnin vaihtaminen ei tarkoita uuden projektion luomista. Q52: CW:n Open ja Reload palauttavat näkyvän projektiokattavuuden muodostamalla yhden projektion kutakin parentitonta hierarkiaketjua varten; ei pysyvää piilotettua ketjua. Tarkennus DAG-overlapiin: projektiorekisterin yksilöllinen juuriviite on eksplisiittinen parentiton kanoninen Entity. Saman jaetun lapsen kuuluminen kahteen juuresta johdettuun projektioon on kahden reitin esityskattavuutta, ei uusi kanoninen Entity eikä ylimääräinen saman rootin projektio. Projektion jäsenyys perustuu vain eksplisiittisiin hierarkia-Linksuhteisiin. Visuaalisia ketjukopioita ei tehdä.",
          "acceptance_observation": "Irrota B:n parent-Link: B saa projektiojuuren roolin ja projektiolistamerkinnän, sen alihierarkia pysyy canvaksella; ketjulla on yksi projektio. Linkitä B uudelle parentille C: B:n entinen projektiomerkintä poistuu ja B:n ketju kuuluu C:n projektioon, ilman Entity-kopioita. Päällekkäiset A→C→D ja B→C→D: projektiojuuret ovat A ja B (kumpikin kerran), C ja D pysyvät yksittäisinä kanonisina Entityinä ja molemmista juurista on eksplisiittinen reittikattavuus; ei erillistä kokoketjun projektiota jokaisesta reittivalinnasta.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Q52: CW:n Open ja Reload palauttavat näkyvän projektiokattavuuden muodostamalla yhden projektion kutakin parentitonta hierarkiaketjua varten; ei pysyvää piilotettua ketjua.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "current_release_2026_11_20": {
              "task": "C-04",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Derived root coverage in an overlapping multi-parent DAG",
              "topology_definition": "Use only applicable explicitly typed parent/hierarchy Links in accepted CW; never derive parentage from screen geometry, labels or layout.",
              "projection_registry": "Exactly one projection descriptor per distinct parentless canonical root identity; an Entity reachable from multiple roots may be a member of multiple projection coverage sets, without being copied in CW.",
              "routing": "Enumerate reachable edges/path contexts without discarding shared descendants; display occurrences are derived views that reference the same exact canonical ID.",
              "constraints": [
                "No duplicate root projection per path",
                "No canonical Entity/Link duplication",
                "No automatic reparenting or forced layout owner",
                "No implicit canonical ordering from sort/render order"
              ],
              "boundary": "Geometric layout-owner choice remains a presentation-only concern under LY-017. Rootless/cyclic invalid hierarchy has no inferred synthetic root: surface as unresolved diagnostic and preserve canonical Links.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-002",
          "name": "Projection-only Remove ja root-monivalinnan kanoninen poisto",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q44_q45_single_root_with_q46_multiselect_exception",
          "trigger_or_input": "Projection/Remove tai yksin valitun aktiivisen tarkastelujuuren Delete; erikseen root mukana monivalinnan Delete-toiminnossa",
          "behavior_or_output": "Yksin valitun aktiivisen tarkastelujuuren Delete tai Projection/Remove pyytää vahvistuksen ja poistaa vain kyseisen projektioesityksen nykyisestä session-näkymästä muuttamatta CW:n Entityjä tai Linkkejä. Undo palauttaa saman esityksen, Redo poistaa sen uudelleen. Jos root kuuluu useamman Entityn Delete-valintaan, Confirm poistaa valitut kanoniset Entityt ja niiden incident Linkit yhtenä CW-muutoksena.",
          "critical_constraints": "Q50: kullakin parentittomalla hierarkiaketjulla on yksi projektio eikä projection-only-poisto luo toista instanssia. Q52: sessionin projektio-only-poisto ei tee pysyvää piilomerkintää; Open/Reload rekonstruoi ketjujen projektiot. Monivalinnan root-vahvistus koskee koko CW-poistoa. Kanonisen Entityn poisto voi jättää aiemman view-root-paikan ilman poistettua Entityä ja nostaa selviytyneet parentittomat ketjut projektiorooleihin, mutta ei luo sceneen uusia ketju- tai Entity-kopioita.",
          "acceptance_observation": "Projection-only Remove → Cancel säilyttää kaiken; Confirm poistaa vain esityksen Sessionista → Undo palauttaa → Redo poistaa uudelleen; CW-diff tyhjä. Open/Reload palauttaa parentittoman ketjun projektion. Root + muu Entity -monivalinta → Cancel säilyttää CW:n, Confirm poistaa molemmat valitut Entityt ja incident Linkit yhdellä CW-revisiolla.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän tarkennus 16.11.2026 Q44: \"koko projektio poistuu, mut tähän tulee varmistusdialogi\"; \"ei koske CW:hen vain projektio poistuu\". Q45 A: myös projektioinstanssin poistaminen on Undo/Redo-palautettavissa, vaikka CW:n Entity- ja Link-sisältöä ei muuteta. Q46: monivalinta root+muut Entityt poistaa kaikki valitut Entityt ja viittaukset vahvistuksen jälkeen. Q47: vanha projektioinstanssi säilyy rootittomana; irronneet hierarkiaketjut muodostavat omat projektiot. Q50: rinnakkaisinstanssit on suljettu pois. Ainoan projektion Delete-käytöksen suhde ketjun visualisointiin on vielä avoin (Q51). Q52: projection-only Delete on työtilassa väliaikainen esitystoimi; Open/Reload muodostaa parentittomien ketjujen projektiot takaisin CW:stä. Ei pysyvää piilomerkintää tai CW:n Entity/Link-muutosta.",
          "dc_temp_audit_disposition": "architecture_ownership_pending_q52_resolved_reentry",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-002"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-05",
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "source": "Q44-Q52",
            "remark": "Projection-only Delete is temporary session projection removal; Reload reconstructs parentless chains, Undo restores projection without canonical mutation.",
            "basis": "PR-002/022, EN-007, BA-003, Q44–Q52",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-003",
          "name": "Valitse aktiivinen projektio",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projektiolistasta valinta",
          "behavior_or_output": "Näytä kyseisen instanssin ohjaimet",
          "critical_constraints": "Muiden projektioiden asetuksia ei korvata",
          "acceptance_observation": "Aktiivisen instanssin konteksti vastaa valintaa",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-004",
          "name": "Näytä/piilota projektio",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Visibility",
          "behavior_or_output": "Vaihda yhden instanssin näkyvyyttä",
          "critical_constraints": "Visibility ei ole Entity-delete",
          "acceptance_observation": "Muiden instanssien näkyvyys ennallaan",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-005",
          "name": "Ei rinnakkaisia projektioita samasta hierarkiaketjusta",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q50_supersedes_previous_feature",
          "trigger_or_input": "Aiemman mallin Projection/Add samaan ketjuun; projektioiden hallinta",
          "behavior_or_output": "Saman hierarkiaketjun useita rinnakkaisia projektioinstansseja ei muodosteta. Ketjulla on yksi projektio; juurinäkymän ja näkymäasetusten muutokset kohdistuvat tähän projektioon.",
          "critical_constraints": "Q50 korvaa aiemman PR-005:n rinnakkaisinstanssivaatimuksen. Tämä ei muuta CW:n semantiikkaa tai peräkkäisten ketjujen topologioita. Rinnakkaisia projektioita saman ketjun esittämiseen ei vaadita eikä tule luoda. Q52: myös Open/Reload-rekonstruktio noudattaa täsmälleen yhtä projektiota per parentiton hierarkiaketju. Q53: sama Entity voi näkyä useina eri topologioiden occurrence-esityksinä yhden projektion sisällä; niitä voi yhdistää ==:lla read-only-näkymäksi, mutta toista saman ketjun projektiota ei luoda.",
          "acceptance_observation": "Sama ketju näkyy täsmälleen yhdessä projektiossa. Set as root ja nuolinäppäinnavigointi eivät lisää toista projektioinstanssia.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Vanhempi suunnitelma salli saman CW:n rinnakkaiset projektiot. Q50 kumosi saman hierarkiaketjun osalta tämän; ei toteuteta vanhaa PR-005-toimintoa rinnakkaisprojektioina. Q52: myös Open/Reload-rekonstruktio noudattaa täsmälleen yhtä projektiota per parentiton hierarkiaketju.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-01",
            "status": "aligned_with_current_decision",
            "source": "Q50/Q52/Q53",
            "remark": "Exactly one projection per hierarchy chain; == occurrences within same projection."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-006",
          "name": "Valitse instanssin topologia",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Topology",
          "behavior_or_output": "Aseta näkyvän johdetun topologian tyyppi",
          "critical_constraints": "Ei vaihda kanonisia Link-tyyppejä",
          "acceptance_observation": "Vain esitystila vaihtuu",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-007",
          "name": "Valitse 2D tai 3D",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Display",
          "behavior_or_output": "Aseta dimensio muille kuin StructureTreelle",
          "critical_constraints": "StructureTree pakotetaan aina 3D:ksi",
          "acceptance_observation": "Sallittu dimensio avaa oikean geometriakäsittelijän",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-008",
          "name": "StructureTree 3D-only",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Valitse structure_tree",
          "behavior_or_output": "Siirrä projektio aina 3D-esitykseen",
          "critical_constraints": "2D ei saa olla edes valittavissa",
          "acceptance_observation": "Käyttöliittymä ja malli kieltävät 2D-pyynnön",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-009",
          "name": "Korjaa vanha 2D Tree -esitystila",
          "scope": "ingress_compatibility_only",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Lataa aiempi 2D Tree instance",
          "behavior_or_output": "Esitystason normalisointi tai WebSVG members/model-fallback",
          "critical_constraints": "Kanoninen CW säilyy",
          "acceptance_observation": "Ei rakenneta vanhaa raskasta 2D Tree -geometriaa",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "ingress_compatibility_only",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-010",
          "name": "Set as root — aseta valittu Node projektion juureksi",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15",
          "trigger_or_input": "Node context menu: Set as root; sama juureen navigointi on käytettävissä nuolinäppäimillä",
          "behavior_or_output": "Valitusta Nodesta tulee kyseisen projektion tarkastelujuuri; Generations/Depth lasketaan valitusta Nodesta alaspäin. Sama lopputila kuin navigoimalla kyseiseen Nodeen nuolinäppäimillä.",
          "critical_constraints": "Ei uutta kanonista Entityä, CW-mallia, rakenteellista parent-suhdetta eikä erillistä re-root-algoritmia. \"Uusi projektio\" tarkoittaa samaan dataan kohdistuvaa juurinäkymän vaihtoa; uuden projektioinstanssin luontia ei edellytetä. Q50: yhdellä ketjulla on vain yksi projektio; Set as root ei monista sitä.",
          "acceptance_observation": "Kun B asetetaan juureksi, Generations=1 näyttää B:n ja sen välittömän lapsigeneraation. Sama projektiojuuri ja näkyvä generaatiorajaus saavutetaan navigoimalla B:hen nuolinäppäimillä. CW ja linkkien identiteetit pysyvät ennallaan.",
          "functional_owner": "ProjectionRegistry + ProjectionState (rootin omistus); NavigationController (molempien syöttötapojen dispatch)",
          "ui_location": "Noden context menu: Set as root; nuolinäppäinnavigointi yhteisessä scenessä",
          "ui_location_status": "user_confirmed_2026_11_15",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän suora tarkennus 15.11.2026: \"Set as root\" toimii käytännössä samoin kuin kyseiseen Nodeen surffaaminen nuolinäppäimillä. Ei erillistä uutta projektionluontitoimintoa.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-011",
          "name": "Generations/Depth",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Generations",
          "behavior_or_output": "Säädä näkyvää rekursiosyvyyttä",
          "critical_constraints": "Ei poista tai yhdistä kanonisia Entityjä",
          "acceptance_observation": "Rajauksen ulkopuoliset kohteet pysyvät CW:ssä",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-012",
          "name": "Hierarchy",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Hierarchy",
          "behavior_or_output": "Valitse käsiteltävä hierarkia/topologia",
          "critical_constraints": "Erota layout-, working- ja rendered topology",
          "acceptance_observation": "Ei muuta Linkin parent/child/owner-dataa",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-013",
          "name": "Projektioketjun sijainti: kanoninen root-Transform ja ProjectionSpace-esitys",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Raahaa parentitonta projektiojuurta tai muuta projektion esityskohtaista sijoittelua",
          "behavior_or_output": "Parentittoman root-noden kanoninen Node drag siirtää näkyvää alihierarkiaa ja hyväksytty Drop kirjoittaa yhden CW-Transform-commitin root-Entitylle. Erikseen valittu projektion esityskohtainen sijoittelu on käyttäjän ProjectionSpace-tilaa.",
          "critical_constraints": "Noden kanonista Transformia ja ProjectionSpacen esityskohtaista offsetia ei pidä käsitellä samana kenttänä. Jälkeläisten parent-relative Transformeja ei kirjoiteta uudelleen. Fyysisten koordinaattien muunnos- ja tallennuskenttiä ei päätellä tästä yleissopimuksesta.",
          "acceptance_observation": "Root-noden kanoninen drag → yksi CW-revisio vain root-Transformille; jälkeläiset liikkuvat yhdessä. Erillinen projektioasettelun muutos ei muuta kanonista Entity/Link-merkitystä.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_node_drag_single_commit_relative_position",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 13 nykyisessä keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-013"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "Core ENTITY_LOCATION + PROJECTIONSPACE_KEY; Q13; PR-013 prior clause",
            "doc_evidence_ref": "#DOC:Structure:PR/PR-013",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-014",
          "name": "Projektion esityskohtainen rotaatio",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Käännä yksittäisen hierarkiaketjun projektioesitystä",
          "behavior_or_output": "Muuta projektioesityksen rotaatiota käyttäjän ProjectionSpace-tilassa. Kanoninen CW-sisältö ja sen Link-kohteet säilyvät.",
          "critical_constraints": "Esitysrotaatio ei ole Entityn kanonisen Transformin uudelleenkirjoitus eikä Linkin suunnan tai semantiikan muutos. Täsmällistä pysyvää kenttänimeä ei oleteta.",
          "acceptance_observation": "Valittu projektiogeometria kiertyy; toiset projektioesitykset ja CW:n Entity/Link-sisältö eivät muutu.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-014"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "17.11 ProjectionSpace current; Core PROJECTIONSPACE_KEY",
            "doc_evidence_ref": "#DOC:Structure:PR/PR-014",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-015",
          "name": "Projektion esityskohtainen skaala",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Skaalaa yksittäinen projektioesitys",
          "behavior_or_output": "Muuta esityskohtaista skaalaa käyttäjän ProjectionSpace-tilassa.",
          "critical_constraints": "Kanoniset Entity-identiteetit, Linkit ja authoroidut CW-Transformit säilyvät. Tämä ei määrittele fyysistä tallennuskentän nimeä.",
          "acceptance_observation": "Valittu projektio skaalautuu muuttamatta CW:n kanonista Entity/Link/Transform-sisältöä tai muita projektioita.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-015"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "17.11 ProjectionSpace current; Core PROJECTIONSPACE_KEY",
            "doc_evidence_ref": "#DOC:Structure:PR/PR-015",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-016",
          "name": "Projektioesityksen paikallinen offset",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Hyväksy projektion esityskohtainen offset-muutos",
          "behavior_or_output": "Muuta käyttäjän ProjectionSpaceen kuuluvaa esityskohtaista offsetia vaikuttamatta kanoniseen Node Transformiin.",
          "critical_constraints": "Ei globaalia layout-writeria eikä toisen projektioesityksen offsetin muuttamista. Fyysinen talletusavain ja revisiomekanismi ovat erillisen pysyvyyssopimuksen asioita.",
          "acceptance_observation": "Offset vaikuttaa vain valittuun projektioesitykseen; CW:n kanoninen sisältö ja muiden projektioiden offsetit säilyvät.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-016"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "17.11 ProjectionSpace current; Core LAYOUT_PROJECTION_ONLY/PROJECTIONSPACE_KEY",
            "doc_evidence_ref": "#DOC:Structure:PR/PR-016",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-017",
          "name": "Kameranäkymän tila yhteisessä scenessä",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q54_camera_does_not_jump_on_projection_selection",
          "trigger_or_input": "Valitse projektio projektiolistasta; muuta kameraa erikseen navigoinnilla",
          "behavior_or_output": "Projektion valinta ei liikuta tai käännä kameraa. Mahdolliset projektiokohtaiset näkymäarvot eivät aktivoidu automaattisesti valinnan seurauksena.",
          "critical_constraints": "Yksi näkyvä scene ja aktiivinen kameranäkymä. Projektion asetukset eivät pakota kameraa toiseen poseen valittaessa. Mahdollinen eksplisiittinen saved-view-toiminto on eri toiminto; sellaista ei tässä päätöksessä lukita.",
          "acceptance_observation": "Valitse projektio B projektion A jälkeen: kameran position/orientation ei muutu, eikä käyttäjä menetä nykyistä kuvakulmaa.",
          "functional_owner": "CameraState + NavigationState; ProjectionRegistry omistaa vain projektion valinnan",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-018",
          "name": "Näkymän preset",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection/Preset",
          "behavior_or_output": "Tallenna ja aktivoi nimetty esityskonfiguraatio",
          "critical_constraints": "Ei kanoninen CW-preset ellei erikseen määritelty",
          "acceptance_observation": "Layoutin toistettava palautus",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-019",
          "name": "ProjectionSpacen käyttäjäkohtaisen esitystilan palautus",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Käyttäjä tallentaa tai palauttaa projektionsa pysyvää esitystilaa",
          "behavior_or_output": "Säilytä ja palauta käyttäjän ProjectionSpaceen kuuluvat topologia-, tarkastelujuuri-, näkyvyys-, transform- ja muut esitystilavalinnat täsmällisen CW-identiteetin perusteella.",
          "critical_constraints": "ProjectionSpace on CW:n ulkopuolinen käyttäjän esitystilan omistaja, ei toinen semanttinen CW. Käyttäjän ProjectionSpace säilyy CW:n poissaolosta tai poistamisesta riippumatta, kunnes se poistetaan erillisellä eksplisiittisellä toimella. CW:n duplikointi ei kopioi ProjectionSpacea automaattisesti. Yksi projektio per parentiton hierarkiaketju säilyy.",
          "acceptance_observation": "Pysyväksi hyväksytty ProjectionSpace-tila palautuu käyttäjälle oikean CW-identiteetin yhteydessä; kanoninen CW ei muutu. CW:n puuttuminen ei hiljaisesti poista käyttäjän ProjectionSpacea.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "17.11 ProjectionSpace user correction; Core PROJECTIONSPACE_KEY; Q50",
            "doc_evidence_ref": "#DOC:Structure:PR/PR-019",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-020",
          "name": "Projektioiden välinen riippumattomuus",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Muuta projektio A:n asetusta",
          "behavior_or_output": "B ei vaihdu",
          "critical_constraints": "Yksi CW ei tarkoita yhteisiä projektioasetuksia; kullakin hierarkiaketjulla on yksi projektio (Q50). Yhteisessä scenessä kameran nykyinen asento ei kuitenkaan vaihdu projektioselectissä (Q54).",
          "acceptance_observation": "B:n layout/visibility ei muutu",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_021",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-021",
          "name": "Projektioiden yhteinen CW-päivitys",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Hyväksy editorin muutos",
          "behavior_or_output": "Kaikki saman lähteen projektiot reprojisoidaan",
          "critical_constraints": "Revision vastaa yhteistä snapshotia Q50: samaan CW:hen kohdistuvat päivitykset näkyvät kaikkien siihen liittyvien hierarkiaketjujen yksittäisissä projektioissa; ei saman ketjun rinnakkaisprojektioita.",
          "acceptance_observation": "Uusi Entity näkyy soveltuvissa projektioissa",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-021"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_PR_022",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "PR-022",
          "name": "Projektioesityksen sulkeminen ei poista kanonista sisältöä",
          "scope": "in_scope",
          "specification_status": "current_target_with_locked_3d_tree",
          "trigger_or_input": "Projection-only Remove tai CW:n Open/Reload",
          "behavior_or_output": "Vahvistettu projektioesityksen Remove vaikuttaa tilapäiseen session-esitykseen, ei CW:n Entityihin tai Linkkeihin. Open/Reload muodostaa uudelleen yhden projektion kutakin parentitonta hierarkiaketjua varten.",
          "critical_constraints": "Yksi projektio per hierarkiaketju (Q50). Ei pysyvää piilomerkintää (Q52), ei Entity/Link-poistoa eikä muiden hierarkiaketjujen muutosta.",
          "acceptance_observation": "Remove jättää CW:n Entityt ja Linkit ennalleen. Open/Reload palauttaa poistettuun parentittomaan ketjuun yhden projektion.",
          "functional_owner": "ProjectionRegistry + ProjectionState",
          "ui_location": "Projection / View -valinnat ja projektioinstanssin omat asetukset",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/projection_instance"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/current_3d_only_policy_exact_behavior"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Q52: Remove ei tee CW-ketjua pysyvästi näkymättömäksi; Open/Reload muodostaa puuttuvan projektion uudelleen CW:stä.",
          "dc_temp_audit_disposition": "architecture_ownership_pending_q52_resolved_reentry",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:PR",
            "clause_id": "PR-022"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-05",
            "status": "DRAFT_RECONCILED_WITH_CURRENT_USER_DECISIONS",
            "source": "Q52",
            "remark": "Old acceptance mentions 'other projections' despite same-chain uniqueness; Reload reconstructs.",
            "prior_wording_retained_in_doc_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_PR_022",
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
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_022"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_009_TO_PR_019",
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
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_019"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_NV_008_TO_PR_010",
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
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_010"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_TO_001_TO_PR_008",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:TO",
          "property_ref": "REQ_TO_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_008"
        },
        "properties": {}
      }
    }
  ]
}
