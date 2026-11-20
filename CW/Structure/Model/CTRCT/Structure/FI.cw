{
  "id": "#CTRCT:Structure:FI",
  "name": "CW-lähde, paketti ja työtila — Requirements contract",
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
          "#ABS:Structure:FI"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-001",
          "name": "Avaa CW-paketti",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_locked_source_readonly",
          "trigger_or_input": "File → Open; käyttäjä valitsee CW-tiedoston paikallisessa Structure-käytössä",
          "behavior_or_output": "Avaa .cwpgk-tiedosto yhdeksi CW-lähteeksi ja varaa kirjoitusoikeus välittömästi, kun se avataan editointiin. AIGMos-symbolin expose on toinen, erillinen sisääntulo. Jos kirjoitusvaraus on jo toisella, tiedosto/symboli avautuu automaattisesti vain luku -tilassa.",
          "critical_constraints": ".cwpkg on käyttäjän vahvistama kirjoitusvirhe samaan formaattiin. Kirjoitusvaraus hankitaan editointiin avattaessa, mutta sen tekninen toteutus ei vielä ole määritelty. Toisen varauksen takia ei estetä lukemista eikä sallita lähteen muokkaamista; Duplicate-toiminto on tarjolla.",
          "acceptance_observation": "File → Open avaa CW:n editointiin, ja muilta kirjoittajilta kirjoitus estyy jo ennen ensimmäistä muokkausta; rinnakkainen luku pysyy sallittuna. Varatun CW:n toinen avaaja saa navigoitavan, visualisoitavan read-only-näkymän ja Duplicate-vaihtoehdon.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_open_lock_and_expose",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15: A / Open file / AIGMos expose"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_locked_source_readonly_duplicate",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15: varattu CW avataan vain luku -tilassa, Duplicate sallitaan"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Read-only CW:stä Duplicate luo ja varaa kopion sekä vaihtaa editointiin.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-002",
          "name": ".cwpkg-aliaksen hyväksyminen",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Käyttäjä avaa vanhalla päätteellä nimetyn paketin",
          "behavior_or_output": "Käsittele samaan tiedostomuotoon kuuluvana",
          "critical_constraints": "Ei toista formaattia, adapteria tai skeemaa",
          "acceptance_observation": "Sisältö luetaan identtisesti",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-003",
          "name": "Uusi CW: tyhjä aloitus",
          "scope": "in_scope",
          "specification_status": "user_confirmed",
          "trigger_or_input": "File → New → tyhjä aloitus",
          "behavior_or_output": "Aloittaa uuden CW:n tyhjällä model-sisällöllä ilman automaattisia Entityjä tai root-nodeja. File → New -valinnassa voi olla myös mallipohjavaihtoehtoja (FI-014).",
          "critical_constraints": "Kaikkien rootien tunnisteet alkavat # -merkillä. Tyhjä aloitus ei luo oletusrootia. CW:n muut kuin model-osat määräytyvät CW:n määrityksistä, eivät kopioidu yksittäisestä template-vaihtoehdosta. Model-tason päänodet saavat käyttäjän luontitilanteessa itse antaman #-alkuisen tunnisteen, ei automaattisesti generoituja root-tunnisteita.",
          "acceptance_observation": "Valittaessa tyhjä aloitus model on tyhjä. Templit ovat erillisiä vaihtoehtoja ja sisältävät ainoastaan model-sisällön mallipohjan. Ensimmäinen käsin luotu model-tason päänode pyytää tunnistetta ennen luontia.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjä vahvisti tyhjän CW:n ilman oletusrootia, #-alkuiset rootit ja model-templatet. File → New:n templatevalinta kopioi vain templaten model-sisällön uuteen itsenäiseen CW:hen; muut osat tulevat CW:n määrityksistä. Rootin tunniste kysytään käyttäjältä kaikkien model-tason päänodejen luonnissa.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-004",
          "name": "Kanonisten CW-muutosten autocommit ilman erillistä Saveä",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "Hyväksytty CW:lle kuuluva Entity-, Property-, Link- tai kanoninen Transform-muutos",
          "behavior_or_output": "Kirjoita hyväksytty CW-muutos välittömästi aktiiviseen kirjoitusvarattuun CW-lähteeseen yhtenä atomisena revisiona. ProjectionSpaceen kuuluvat käyttäjän esitystilamuutokset tallennetaan sen omalla vastuualueella, eivät CW-committeina.",
          "critical_constraints": "Normaalille CW-editoinnille ei ole erillistä File → Save -toimintoa. Hover, selection, tilapäinen projektioesitys ja keskeneräinen drag-preview eivät ole CW-committeja. Vain hyväksytty kanoninen muutos tuottaa CW-revision; varaus- tai revisiokonflikti ei julkaise keskeneräistä muutosta.",
          "acceptance_observation": "Hyväksytty CW-muutos on toiselta lukijalta luettavissa ilman Saveä. Käyttäjän pelkkä ProjectionSpace-esitysmuutos ei aiheuta semanttista CW-diffiä eikä CW-committia.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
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
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-004"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_CLAUSE_RECONCILED_TO_PRIOR_USER_DECISIONS",
            "decision_source_summary": "15.11 autocommit + 17.11 ProjectionSpace correction; FI-013/BD Core",
            "doc_evidence_ref": "#DOC:Structure:FI/FI-004",
            "previous_wording_preserved_in_DOC_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-005",
          "name": "Tallenna nimellä / CW-paketin vienti kopiona",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15",
          "trigger_or_input": "File → Save As; käyttäjä valitsee kohdetiedoston",
          "behavior_or_output": "Kirjoittaa aktiivisesta CW:stä erillisen pakettikopion järjestelmän ulkopuolelle; alkuperäinen CW jää aktiiviseksi muokattavaksi dokumentiksi.",
          "critical_constraints": "Save As = CW:n export kopiona (vaihtoehto B), ei aktiivisen dokumentin vaihtoa eikä backend-/target-exportia. Tallennettava kopio on CW-paketti; alkuperäiseen dokumenttiin ei tehdä Save As -toiminnon seurauksena muutosta.",
          "acceptance_observation": "Avaa/muokkaa CW A; valitse Save As ja kirjoita CW B. B sisältää vientihetken CW:n. Aktiivinen dokumentti on edelleen A, ja myöhemmät muokkaukset kohdistuvat A:han, eivät automaattisesti B:hen.",
          "functional_owner": "CW Package IO / Export copy; aktiivisen dokumentin valinnan omistaja Document Session",
          "ui_location": "File → Save As (CW export)",
          "ui_location_status": "user_confirmed_function_and_context",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "15.11.2026 käyttäjä valitsi B, koska Save As on käytännössä CW export ulos järjestelmästä. Ei sekoiteta target adapter -exportiin, joka on dc-temp-rajausten ulkopuolella.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-006",
          "name": "Reload – hyväksytyn CW-revision uudelleenluku ja johdettujen projektioiden palautus",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "File → Reload aktiiviselle CW-lähteelle",
          "behavior_or_output": "Lue viimeisin hyväksytty CW-revisio samasta lähteestä. Päivitä johdetut näkymät lähteen uuteen revisionäkymään ja muodosta yksi projektio jokaiselle parentittomalle hierarkiaketjulle. Reload ei peru hyväksyttyjä CW-muutoksia.",
          "critical_constraints": "Normaali CW-editointi kirjoittaa hyväksytyt muutokset heti. Vain sitoutumattomat keskeneräiset eleet voivat vaatia ehdollisen varoituksen; niiden vanhentuneita intenttejä ei saa päästää uuden revision kirjoitukseksi. Sessionin projection-only Delete ei synnytä pysyvää piilomerkintää (Q52). Ei uutta kanonista Entityä eikä toista projektiota samalle ketjulle. Onnistunut Reload aloittaa uuden Undo/Redo-session jakson eikä vanhan revisioympäristön toimintoja voi hyväksyä uudelleen. Jos Reload epäonnistuu tai käyttäjä peruu sen, aktiivinen CW/projektiot/historia säilyvät muuttumattomina; ProjectionSpace-pysyvyys on oma erillinen vastuualueensa.",
          "acceptance_observation": "Hyväksy CW-muutos → Reload: muutos säilyy. Poista projektio session-esityksestä → Reload: parentittoman ketjun yksi projektio muodostuu uudelleen, ja CW:n Entity/Link-sisältö pysyy muuttumattomana. Reloadin jälkeen Undo/Redo on tyhjä; Reloadin epäonnistuessa vanha hyväksytty lähderevisio ja historia pysyvät aktiivisina.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän 15.11.2026 päätös A koskee nimenomaan tilannetta, jossa aktiivisessa CW:ssä on tallentamattomia muutoksia.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-006"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-004, FI-007, RS-011, PR-001, PR-022; Q50/Q52 and 15.11 autocommit.",
            "original_record_retained_in_DOC": true,
            "current_release_2026_11_20": {
              "task": "C-07",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Reload is an atomic source snapshot re-entry and a history epoch boundary",
              "approved_edits": "Always remain in canonical CW, never discarded or replayed from editor command history by Reload.",
              "projection_only_remove": "Session-only removal is not persisted; reconstruct one projection per distinct parentless root.",
              "stale_draft": "Discard or conditionally warn about unaccepted intentions per FI-007; no stale post-Reload commit.",
              "error_path": "Failed reload changes nothing to the active accepted source, projection membership or valid history.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-007",
          "name": "Sitoutumattoman editointieleen käsittely Reloadissa",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "File → Reload tilanteessa, jossa aktiiviseen CW-lähteeseen kohdistuu keskeneräinen muokkaus tai ele",
          "behavior_or_output": "Käsittele vain keskeneräiset, sitoutumattomat muutokset erikseen ja estä niiden vanhentuneiden intenttien myöhempi hyväksyntä tai kirjoitus uuden revision päälle. Ehdollinen käyttäjävaroitus koskee ainoastaan keskeneräisten muutosten hylkäämistä.",
          "critical_constraints": "Reload ei hylkää jo hyväksyttyjä, CW:hen kirjoitettuja muutoksia. Vanhentuneelle Link-/drag-eleelle ei synny Entityä, Linkkiä, revisiota tai Undo-askelta. Yksityiskohtaista modaalin toteutusmuotoa ei päätellä tästä sopimuksesta.",
          "acceptance_observation": "Aloita Link-ele, tee Reload ja yritä vanhan eleen Dropia: vanhaa intenttiä ei kirjoiteta uuteen revisioon. Jo hyväksytyt muutokset säilyvät. Ehdollista varoitusta ei esitetä pelkästään hyväksytyn muutoksen takia.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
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
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-007"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-006, LK-025/LK-027, RS-003/RS-011, 15.11 user autocommit decision.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-008",
          "name": "CW-lähde ja hierarkiaketjujen projektiot",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Avaa CW tai vaihda projektion esitystapaa",
          "behavior_or_output": "Kullekin parentittomalle hierarkiaketjulle muodostuu täsmälleen yksi projektio samasta kanonisesta CW-lähteestä. Topologian, näkyvyyden tai tarkastelujuuren vaihtaminen ei luo saman ketjun rinnakkaista projektioinstanssia.",
          "critical_constraints": "Ei CW/Entity-monistusta per näyttö. Useat topologia-occurrence-esitykset saman projektion sisällä eivät ole uusia projektioita.",
          "acceptance_observation": "CW:n kaksi parentitonta ketjua → kaksi projektiota. Näyttötavan tai tarkastelujuuren vaihto ei kasvata projektiomäärää eikä luo Entity-kopioita.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_reinterpreted_for_different_chains",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-008"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-01",
            "status": "DRAFT_RECONCILED_WITH_CURRENT_USER_DECISIONS",
            "source": "Q50/Q52",
            "remark": "One projection per parentless hierarchy chain; older multi-instance wording not current.",
            "prior_wording_retained_in_doc_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-009",
          "name": "CW:n kanoninen semantiikka ja käyttäjän ProjectionSpace erillisinä tilaluokkina",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "Hyväksytty CW-muutos tai käyttäjän projektio-/workspace-esitystilan muutos",
          "behavior_or_output": "Kanoninen Entity/Property/Link/Transform-muutos tallennetaan CW:n omistamaan tilaan. Käyttäjän ProjectionSpaceen kuuluva esitystila käsitellään CW:n semantiikasta erillään. Keskeneräinen Session-preview ei ole pysyvä muutos.",
          "critical_constraints": "ProjectionSpace on nykyinen käyttäjän esitystilan arkkitehtuuri. Kaikkia projektiotilan muutoksia ei kirjoiteta CW:hen. Tämän yleisvaatimuksen perusteella ei päätellä fyysistä kenttäskeemaa tai yksittäisen kentän tallennusomistajaa.",
          "acceptance_observation": "ProjectionSpace-esitysmuutos ei tuota semanttista Entity/Link-muutosta CW:hen; CW:n kanoninen muutos näkyy saman CW:n projektioissa.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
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
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-009"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-02",
            "status": "DRAFT_RECONCILED_WITH_CURRENT_USER_DECISIONS",
            "source": "2026-11-17 user correction",
            "remark": "ProjectionSpace is current noncanonical presentation-state owner, not historical; blanket CW storage wording is superseded.",
            "prior_wording_retained_in_doc_asset": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-010",
          "name": "Säilytä paketin muu sisältö",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Avaa/muokkaa/tallenna paketti",
          "behavior_or_output": "Assets ja tuntemattomat sivusisällöt eivät katoa perusteetta",
          "critical_constraints": "Roundtrip-eheyden todentaminen vielä avoin",
          "acceptance_observation": "Luetun ja tallennetun paketin ei-muokattu sisältö säilyy",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-011",
          "name": "Aktiivisen CW-lähteen vaihtaminen ja kirjoitusvarauksen vapautus",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Source-valikossa vaihdetaan aktiivisesta CW A:sta CW B:hen",
          "behavior_or_output": "Onnistuneessa lähteen vaihdossa aktiivinen lähde ja johdetut projektiot vaihtuvat B:hen, A:n kesken jääneet intentit eivät ole enää kelvollisia, ja Structuren omistama A:n kirjoitusvaraus vapautetaan heti. B avautuu muokattavaksi vain, jos sen kirjoitusvaraus saadaan; muuten sen luku ja navigointi on sallittu read-only-tilassa.",
          "critical_constraints": "Ei vahvistettujen CW-muutosten menettämistä: hyväksytyt muutokset on jo kirjoitettu. Vain Structuren omistama A:n varaus vapautetaan; toisten käyttäjien varauksia ei vapauteta. Epäonnistuneen lähteen vaihdon tarkka palautumiskäytäntö ei ole tämän käyttäjäpäätöksen määrittämä, eikä sitä saa olettaa onnistuneen vaihdon kuvauksesta. Täsmennetty failure/terminal-rajalla: jos B-lähteen avaus epäonnistuu, A:n aktiivinen lähde ja siihen omistettu kirjoitusvaraus eivät vaihdu eivätkä A:n hyväksytyt revisiot katoa; B:n tilapäiset resurssit ja omat varaukset siivotaan. Toisen varaama, mutta muuten luettava B avautuu sen sijaan onnistuneesti read-only-tilaan. Vanhojen A-intenttien invalidointi tapahtuu vasta onnistuneessa lähteen vaihdossa.",
          "acceptance_observation": "Onnistunut A → B: vanhan A:n muokkausvaraus vapautuu eikä A:n vanha valinta/ele voi kirjoittaa B:hen; toinen istunto saa edelleen lukea varattua B:tä read-only-tilassa. Virheellinen B-paketti: A ja sen editointivaraus säilyvät; B:n aiempi writer ei voi muuttua meidän omistamaksi. B:n ollessa vain toisen kirjoittajan lukitsema B avautuu read-onlyksi ja onnistunut vaihto vapauttaa oman A-varauksen.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_release_previous_reservation_on_switch",
              "original_source_label": "Käyttäjän päätös 2026-11-15 (kysymys 12)"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-011"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-001/004, BD-012/013/014, RS-003/011, 15.11 question 12.",
            "original_record_retained_in_DOC": true,
            "current_release_2026_11_20": {
              "task": "C-06",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Rollback on failed switch while preserving established successful-switch semantics",
              "exception": "Failed parse/resolve/required source access must not leave a half-switched application.",
              "preserves": [
                "A source identity",
                "A committed CW revision",
                "A owned writer reservation",
                "A view and valid source-scoped commands"
              ],
              "new_source_readonly": "A read-capable B with exclusive writer elsewhere constitutes a successful read-only open, not an error.",
              "boundary": "Crash-safe physical reservation scheme remains an implementation detail under BD-014.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-012",
          "name": "Avaa suurehko CW",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_planned",
          "trigger_or_input": "Paketin avaaminen",
          "behavior_or_output": "Näytä suuret Entity- ja Link-joukot ilman automaattista kallista planar StructureTreeä",
          "critical_constraints": "Ei 2D all_entities structural_matrix -autoluontia",
          "acceptance_observation": "Käyttöliittymä pysyy käsiteltävänä",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-013",
          "name": "CW-revision atominen julkaisu vain hyväksytystä muokkausoperaatiosta",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "CW-editointitoiminto hyväksytään kirjoitettavalle CW-lähteelle",
          "behavior_or_output": "Julkaise hyväksytty kanoninen operaatio välittömästi yhtenä CW-revisiona, kun lähteen kirjoitusvaraus ja operaation revision esiehdot täyttyvät. Kaikkien saman lähteen projektioiden kanoninen tietopohja seuraa hyväksyttyä revisiota.",
          "critical_constraints": "Keskeneräinen, hylätty, varauskonfliktinen tai vanhentuneeseen revisioon perustuva operaatio ei kirjoita CW:tä. Yhdistetty operaatio on atominen: Entity/Link-osasia ei julkaista puolittain. ProjectionSpace-esitystilamuutos ei automaattisesti ole CW-revisio. Ei erillistä Saveä.",
          "acceptance_observation": "Hyväksytty muutos näkyy muissa saman CW-lähteen näkymissä ilman Saveä. Vanhentuneella revisiolla tai kirjoitusvarauksetta tehty yritys ei muuta CW-revisiota eikä julkaise osittaista muutosta.",
          "functional_owner": "CWModelStore + PackageIO + SourceUI",
          "ui_location": "File / Source / työtilan ylätaso",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/cw_package_and_storage"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/manual_regression_matrix"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/8"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/scope"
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
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-013"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-004, BD-012, RS-002/003/004/006, LK-005, EN-007.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-014",
          "name": "Uuden CW:n model-templatevalitsin",
          "scope": "in_scope",
          "specification_status": "user_confirmed",
          "trigger_or_input": "File → New → templatevalitsin",
          "behavior_or_output": "Käyttäjä voi valita uuden CW:n model-pohjan erillisestä templates-hakemistosta; jokainen vaihtoehto on omassa alihakemistossaan. Valitun pohjan model-sisältö kopioidaan uuteen CW:hen, josta tulee itsenäinen dokumentti.",
          "critical_constraints": "Template koskee ainoastaan model-hakemiston lähtösisältöä; ei live-viittausta templateen tai jälkikäteen automaattisesti päivittyvää sidosta. Muu CW muodostuu määrityksistä. Tyhjä aloitus on mahdollinen. Root-ID:t alkavat #.",
          "acceptance_observation": "Valittu template täyttää uuden CW:n vain model-sisällön. Luotu dokumentti ei muutu, kun alkuperäistä templatea myöhemmin muutetaan. Tyhjä valinta tuottaa tyhjän modelin.",
          "functional_owner": "SourceUI + PackageIO + CWModelStore",
          "ui_location": "File → New / templatevalitsin",
          "ui_location_status": "user_confirmed_context_exact_widget_placement_unlocked",
          "source_references": [
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_model_templates",
              "original_source_label": "Käyttäjän 15.11.2026 tarkennus tässä keskustelussa"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjä vahvisti 15.11.2026 templatevalitsimen ja sen, että template kopioidaan itsenäisen uuden CW:n model-lähtösisällöksi (vaihtoehto A). Templateen ei jää live-viittausta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_FI_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "FI-015",
          "name": "Kirjoitusvaratun CW:n itsenäinen Duplicate-kopio",
          "scope": "in_scope",
          "specification_status": "user_confirmed_locked_2026_11_15_duplicate_reserve_edit",
          "trigger_or_input": "Read-only-tilaan avattu, toisen kirjoittajan varaama CW → Duplicate",
          "behavior_or_output": "Luo alkuperäisestä kanonisesta CW:stä uusi, erillisen CW-identiteetin omaava kopio. Hanki kopion oma kirjoitusvaraus ennen sen editoinnin sallimista ja vaihda kopio aktiiviseksi kirjoitettavaksi CW:ksi.",
          "critical_constraints": "Alkuperäisen kirjoitusvarausta tai sisältöä ei muuteta. Kopio ei saa jakaa alkuperäisen CW:n identiteettiä; käyttäjän henkilökohtaista ProjectionSpacea ei kopioida uuteen identiteettiin. Alkuperäisen CW:n lukeminen ja navigointi oli sallittu jo read-only-tilassa. Kopion nimen ja tallennuspaikan yksityiskohtia ei ole tämän sopimuksen perusteella lukittu.",
          "acceptance_observation": "Varattu CW → read-only → Duplicate → uusi CW_ID ja sen oma varaus → kopio muokattavissa, alkuperäinen edelleen toisen omistajan varaama ja muuttumaton; uuden CW_ID:n ProjectionSpace ei sisällä automaattisesti alkuperäisen käyttäjäprojektioita.",
          "functional_owner": "PackageIO + CWModelStore + SourceUI (looginen toiminnallinen vastuu, toteutuspaikka myöhemmin)",
          "ui_location": "File / Source; myös lukitun CW:n read-only-tilan toimintotarjonnassa",
          "ui_location_status": "context_confirmed_precise_placement_not_locked",
          "source_references": [
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_locked_source_readonly_duplicate",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15: varattu CW avataan vain luku -tilassa, Duplicate sallitaan"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_duplicate_reserve_edit",
              "original_source_label": "Käyttäjän vastaus keskustelussa 2026-11-15 kysymykseen 11"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän päätös kysymykseen 11: ”Doplikointi > varaus ja eiku sorvaamaan”. Ei enää avointa kysymystä automaattisesta siirtymisestä kopion editointiin.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:FI",
            "clause_id": "FI-015"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "FI-001, BD-012/013, Core PROJECTIONSPACE_KEY, 15.11 duplicate user decision.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_002_TO_FI_004",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_FI_008",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_008"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_001_TO_FI_006",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_022_TO_FI_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_022"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_003_TO_FI_007",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_012_TO_FI_001",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_001"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_013_TO_FI_001",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_001"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_012_TO_FI_015",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_013_TO_FI_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_014_TO_FI_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_014"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_011_TO_FI_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_013_TO_FI_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_013"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_002_TO_FI_013",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_003_TO_FI_013",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_FI_013",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_013"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_004_TO_FI_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_004"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_009_TO_FI_015",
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
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_001_TO_FI_012",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:FI",
          "property_ref": "REQ_FI_012"
        },
        "properties": {}
      }
    }
  ]
}
