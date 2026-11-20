{
  "id": "#CTRCT:Structure:BD",
  "name": "Rakenne ja auktoriteettirajat — Requirements contract",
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
          "#ABS:Structure:BD"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-001",
          "name": "Yksi CW-SSOT",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Avaa tai muokkaa mitä tahansa työtilassa",
          "behavior_or_output": "Renderöinti ja editointi käyttävät yhtä kanonista CW-dokumenttia",
          "critical_constraints": "Johdetut puut ja projektiot eivät ole uusi kanoninen lähde",
          "acceptance_observation": "Sama muutos näkyy kaikissa saman CW:n projektioissa",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-002",
          "name": "FILE–Entity–Node-identiteetti",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Mallissa näkyy FILE",
          "behavior_or_output": "Sama FILE näkyy yhtenä kanonisena Entity/Node-kohteena",
          "critical_constraints": "Function ja Method eivät ole itsenäisiä FILE-Entityjä",
          "acceptance_observation": "Sama identiteetti pysyy esityksestä riippumatta",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-003",
          "name": "Propertyn owner-scoped identiteetti",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Valitaan Property",
          "behavior_or_output": "Kohde välitetään muodossa entity_ref + property_ref",
          "critical_constraints": "Property.id yksin ei ole globaali tunniste",
          "acceptance_observation": "Samannimiset Propertyt eri Entityissä pysyvät erillisinä",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-004",
          "name": "Link on Property",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Valitaan Link tai sen viiva",
          "behavior_or_output": "Käsitellään omistavan Entityn Link Propertyä",
          "critical_constraints": "Viiva, socket tai aggregate edge ei ole uusi Link",
          "acceptance_observation": "Tallennuksessa syntyy tai muuttuu vain kanoninen Property",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-005",
          "name": "Ei semantiikan päättelyä geometriasta",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Käyttäjä siirtää tai muotoilee solmua",
          "behavior_or_output": "Muuttuu vain sallittu geometria/esitystila",
          "critical_constraints": "Väri, muoto, sijainti tai label eivät päätä CW-tulkintaa",
          "acceptance_observation": "Semanttinen arvo ei muutu visuaalisen editin jälkeen",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-006",
          "name": "Sama operaatio 2D:stä ja 3D:stä",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "UI toiminto eri geometriasta",
          "behavior_or_output": "Kutsu samaa EditorCommandia",
          "critical_constraints": "Ei renderer-kohtaisia kanonisia kirjoittajia",
          "acceptance_observation": "Identtinen käyttäjän intent tuottaa identtisen CW-muutoksen",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-007",
          "name": "Yksi kirjoittaja, välitön CW-commit",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_autocommit",
          "trigger_or_input": "Käyttäjä hyväksyy CW:tä muuttavan editointioperaation",
          "behavior_or_output": "Kirjoita muutos heti varattuun CW-symboliin yhden EditorStore/write-rajapinnan kautta; julkaise uusi revisio projektioille.",
          "critical_constraints": "Ei erillistä Save-vaihetta eikä selaimen tai rendererien rinnakkaisia CW-malleja. Kirjoitusvaraus hankitaan heti editointiin avattaessa; muiden kirjoittajien kirjoitussuoja säilyy.",
          "acceptance_observation": "Hyväksytyn editin jälkeen CW-symbolia lukemalla nähdään uusi revisio ilman Save-toimintoa.",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_immediate_cw_write",
              "original_source_label": "Käyttäjän päätös keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_open_lock_and_expose",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15: A / Open file / AIGMos expose"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Käyttäjä vahvisti 15.11.2026 CW-symbolin kirjoitussuojan ja lukemisen sallimisen.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-008",
          "name": "Erottele valinta, fokus ja kamera",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Käyttäjä valitsee tai navigoi",
          "behavior_or_output": "Selection, focus ja projection camera säilyvät erillisinä",
          "critical_constraints": "Ne eivät ole kanonisen Propertyn muutoksia",
          "acceptance_observation": "Focus-vaihto ei tyhjennä selectionia",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-009",
          "name": "Olemassa olevat NodeType- ja Ruleset-identiteetit",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "UI luo tai muokkaa elementin",
          "behavior_or_output": "Käytetään lähteen eksplisiittisiä tyyppejä",
          "critical_constraints": "Ei keksitä uusia schema-arvoja UX:n perusteella",
          "acceptance_observation": "Tallentuneen kohteen tyypin lähde on osoitettavissa",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-010",
          "name": "Kirjastojen itsenäisyys",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Structure käyttää WebGUI/WebSVG/S3D",
          "behavior_or_output": "Structure vastaa kompositiosta",
          "critical_constraints": "Kirjastot eivät pakota riippuvuutta toistensa sisäosiin",
          "acceptance_observation": "Kirjastot säilyvät standalone-käytettävinä",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-011",
          "name": "Ei suorituspolun luvattomia vaikutuksia",
          "scope": "in_scope",
          "specification_status": "locked_invariants",
          "trigger_or_input": "Flow/Action näkyy editorissa",
          "behavior_or_output": "Käyttäjä muokkaa rakennetta, ei suorita ulkoista operaatiota",
          "critical_constraints": "Ei tuotanto-AIGMos suoritussemantiikkaa tähän scopeen",
          "acceptance_observation": "Muutettu diagrammi ei suorita komentoja",
          "functional_owner": "CWModelStore / EditorCommands / Projection Engine",
          "ui_location": "Kaikki näkymät; ei yhtä erillistä dialogia",
          "ui_location_status": "locked_architecture_no_single_widget",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/nonnegotiable_invariants"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_semantics"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-012",
          "name": "CW-symbolin eksklusiivinen kirjoitussuoja",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_lock_on_open",
          "trigger_or_input": "CW avataan editointiin (File → Open tai AIGMos-symbolin expose Structurelle)",
          "behavior_or_output": "Varaa kirjoitusoikeus heti editointisession alkaessa; vain varauksen omistaja saa kirjoittaa CW:hen.",
          "critical_constraints": "A (hankitaan avattaessa, ei ensimmäisestä muokkauksesta). Muut kirjoittajat eivät saa muokata, lukijat voivat lukea; lukon tekninen toteutus avoin. Jos toisella on varaus, sitä ei ohiteta; uusi avaaja on read-only, kunnes saa oman muokkausoikeuden. Duplicate käyttää samaa varausmekanismia luodun kopion editointiin siirryttäessä.",
          "acceptance_observation": "Kun editointiin avaaminen onnistuu, toinen kirjoittaja ei voi muuttaa samaa CW:tä edes ennen ensimmäistä editointia.",
          "functional_owner": "CW-symbolin kirjoitusoikeusraja (looginen vastuu; fyysinen omistaja avoin)",
          "ui_location": "Ei lukittua UI-sijoittelua; käyttöliittymävaikutukset tarkennetaan erikseen",
          "ui_location_status": "not_decided",
          "source_references": [
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_cw_symbol_write_lock",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15"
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
          "comment": "Käyttäjä vahvisti hankintahetken A. Paikallinen tiedostoavaus ja AIGMos-symbolin expose ovat kaksi sisääntuloa, eivät kaksi semanttista tietovarastoa.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-013",
          "name": "CW-symbolin rinnakkainen lukeminen",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_readonly_on_lock",
          "trigger_or_input": "Toinen järjestelmä tai käyttäjä lukee CW-symbolin Structuren editoidessa sitä",
          "behavior_or_output": "Varattua CW-symbolia saa lukea; jos toinen Structure-istunto avaa kirjoitusvaratun CW:n, se avautuu automaattisesti read-only-tilaan.",
          "critical_constraints": "Kirjoitussuoja koskee vain kirjoittamista; lukeminen sallitaan jo avauksessa hankitusta kirjoitusvarauksesta riippumatta. Read-only-tilassa visualisointi ja navigointi toimivat, mutta alkuperäiseen CW:hen kohdistuvat editit estetään; Duplicate-mahdollisuus säilyy.",
          "acceptance_observation": "Toisen kirjoittajan varaus ei estä avaamista ja katselua, mutta estää kaikki alkuperäiseen CW:hen kirjoittavat editointikomennot; Duplicate on tarjolla.",
          "functional_owner": "CW-symbolin luku- ja kirjoitusoikeusraja (looginen vastuu; fyysinen omistaja avoin)",
          "ui_location": "Ei lukittua UI-sijoittelua; käyttöliittymävaikutukset tarkennetaan erikseen",
          "ui_location_status": "not_decided",
          "source_references": [
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_cw_symbol_write_lock",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15"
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
          "comment": "Käyttäjän päätös; ei ota kantaa symboli-API:n toteutukseen tai tallennuksen ajankohtaan.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_BD_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "BD-014",
          "name": "Kirjoitussuojan vapautus",
          "scope": "in_scope",
          "specification_status": "user_confirmed_switch_release_other_lifecycle_open",
          "trigger_or_input": "Aktiivisen kirjoitusvaratun CW-lähteen onnistunut vaihto, eksplisiittinen sulkeminen tai hallittu sammutus; virheellinen lähteen vaihto ja keskeytynyt prosessi käsitellään erikseen.",
          "behavior_or_output": "Vapauta edellisen CW:n kirjoitusvaraus heti aktiivisen CW:n vaihdossa. Vapautetun CW:n saavat muut kirjoittajat varata omien sääntöjensä mukaan. Suljettaessa editoitava CW tai lopetettaessa istunto hallitusti vapautetaan vain kyseisen istunnon omistama kirjoitusvaraus. Jos vaihtoyritys epäonnistuu, alkuperäinen CW A pysyy aktiivisena ja sen kirjoitusvaraus säilyy; mahdollinen tilapäisesti hankittu B-varaus puretaan vain oman omistajuuden perusteella. Prosessin äkillisen kuoleman jälkeen vanhan varauksen turvallinen palautuminen edellyttää todennettua vanhentumista/omistajan poistumista ja atomista uutta varausoikeutta.",
          "critical_constraints": "Lukeminen säilyy mahdollisena muiden kirjoittajien varauksesta huolimatta. Omaa vanhaa varausta ei vapauteta epäonnistuneen vaihtoyrityksen vuoksi, eikä toisen istunnon varausta koskaan vapauteta. Ei rinnakkaisia live-writereita: crash recovery ei saa pakottaa lukkoa vapaaksi ilman luotettavaa omistajuuden ja vanhentumisen todennusta. Fyysinen lukitustekniikka (lease/OS lock/palvelinvaraus) valitaan myöhemmin tämän invariantin puitteissa; kaikki CW-committien odotettu revisio ja kirjoitusvaraus tarkistetaan edelleen.",
          "acceptance_observation": "CW A editointilukossa → vaihdetaan CW B:hen → Structuren kirjoitusvaraus CW A:han vapautuu heti; A:n muokkaus ei edellytä Saveä eikä B:n avaaminen jätä A:ta Structuren lukitsemaksi. Epäonnistunut vaihto A→B jättää A:n aktiiviseksi ja kirjoitettavaksi alkuperäiselle omistajalle; graceful Close/shutdown vapauttaa omistetun varauksen. Simuloidun kaatumisen jälkeinen uusi kirjoittaja pääsee kirjoittamaan vasta, kun vanha varaus on luotettavasti todettu rauenneeksi eikä edellinen voi enää commitata.",
          "functional_owner": "CW-symbolin kirjoitusoikeusraja (looginen vastuu; fyysinen omistaja avoin)",
          "ui_location": "Ei lukittua UI-sijoittelua; käyttöliittymävaikutukset tarkennetaan erikseen",
          "ui_location_status": "not_decided",
          "source_references": [
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_cw_symbol_write_lock",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_open_lock_and_expose",
              "original_source_label": "Käyttäjän täsmennys keskustelussa 2026-11-15: A / Open file / AIGMos expose"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_release_previous_reservation_on_switch",
              "original_source_label": "Käyttäjän päätös 2026-11-15 (kysymys 12)"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Käyttäjän päätös; ei ota kantaa symboli-API:n toteutukseen tai tallennuksen ajankohtaan.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:BD",
            "clause_id": "BD-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "current_release_2026_11_20": {
              "task": "C-06",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Explicit exclusive-writer terminal state and failure recovery contract",
              "transitions": {
                "OPEN_EDIT": "acquire own exclusive reservation before accepted edits, or open read-only",
                "SWITCH_SUCCESS": "activate parsed/readable new source B (editable only if B reservation owned; otherwise read-only), invalidate old source intents, release only own A reservation",
                "SWITCH_FAILURE": "roll back tentative B reservation and transient state; keep A active and its reservation; do not invalidate valid A intents merely because switch failed",
                "CLOSE_OR_GRACEFUL_SHUTDOWN": "invalidate current edit intents and release only own reservation; approved CW edits already committed",
                "PROCESS_CRASH": "no release-of-other-owner; stale reservation can be recovered only after verified expiry/death and fencing against stale writer"
              },
              "invariant": "At most one authorized live writer per CW identity at a time; atomic revision precondition remains mandatory.",
              "implementation_open": "Choose physical lock mechanism and exact timeout/recovery strategy during #LOGIC/Code, subject to exclusivity.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
        },
        "properties": {}
      }
    }
  ]
}
