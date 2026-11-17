{
  "id": "#CTRCT:Structure:LK",
  "name": "Link-mekanismi kokonaisuudessaan — Requirements contract",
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
          "#ABS:Structure:LK"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-001",
          "name": "Aloita Link gesture",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q22_link_drop_create",
          "trigger_or_input": "Vedä lähdeankkurista tai valitse Link",
          "behavior_or_output": "Yksi jaettu idle/link/rewire-state. Kun uusi Link-gesture pudotetaan tyhjään scene-kohtaan, siirrytään NodeType-valitsimeen uuden noden ja Linkin luomiseksi, ei välittömään peruutukseen.",
          "critical_constraints": "Ei erillisiä 2D/3D gesture-storeja. Tyhjä drop ei luo irrallista Linkkiä; NodeType on käyttäjän valinta.",
          "acceptance_observation": "Sama state machine molemmista geometrioista",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. 15.11.2026 käyttäjän kysymyksen 22 päätös: tyhjään pudotettu uusi Link avaa NodeType-valitsimen.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-002",
          "name": "Valitse canonical source endpoint",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Pointerdown anchorissa",
          "behavior_or_output": "Resolvoi Entity tai owner-scoped Property",
          "critical_constraints": "Älä käytä pelkkää piirtokoordinaattia semantic ownerina",
          "acceptance_observation": "Payloadissa eksplisiittinen kohde",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-003",
          "name": "Ehdokaskohteiden näyttö",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Linkin keskeneräinen veto",
          "behavior_or_output": "Näytä kohteet ja sallittu snap-kilpailu",
          "critical_constraints": "Ei luoda linkkiä ennen hyväksyntää",
          "acceptance_observation": "Käyttäjä näkee selkeät kohteet",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-004",
          "name": "Sallitun LinkType-valinta",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse relation type",
          "behavior_or_output": "Käytä avointa link_type_ref-sanastoa",
          "critical_constraints": "Ei yleistä suljettua relation-listaa",
          "acceptance_observation": "Olemassa oleva tyyppi säilyy",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-005",
          "name": "Luo Link",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q32_shared_2d_backplane_3d_front",
          "trigger_or_input": "Pudota hyväksyttyyn olemassa olevaan kohteeseen tai pudota tyhjään ja luo uusi node NodeType-valitsimen kautta.",
          "behavior_or_output": "Olemassa oleva kohde: luo omistavan Entityn Link Property. Tyhjä kohde: NodeType-valitsin → hyväksytty uuden noden ja Linkin yhteisluonti. Tyhjän kohteen hyväksytyssä luontipolussa uusi node käyttää pudotuskohtaa, kun se on vapaa, tai päällekkäisyystilanteessa lähintä vapaata sijaintia ja tukemansa Auto Align -tilan oletusarvoa OFF. Päällekkäisyysväistöä ei rajoiteta parentin pudotuspuolelle. Jos uusi node joutuu väistämään geometrista päällekkäisyyttä, vain uuden noden paikka muuttuu; ennestään olemassa olevat nodet pysyvät paikoillaan Päällekkäisyyttä tarkastetaan kaikkien näkyvien, samaa geometrisesti mahdollista törmäystilaa käyttävien projektioiden nodien välillä; yhteisen 2D-takatason ja 3D-etualan välistä erillistä collision-testiä ei tarvita.",
          "critical_constraints": "Owner ja direction määräytyvät kanonisista säännöistä/eksplisiittisestä datasta. Tyhjään pudotus ei saa luoda Linkkiä ilman uutta hyväksyttyä kohdetta. Auto Align -järjestelyä ei käynnistetä automaattisesti tämän uuden noden syntyessä. Pudotuskohtaan mahtumattoman uuden noden paikan haku on geometrinen operaatio, ei uuden Link- tai NodeType-säännön tulkinta. Collision-väistö EI saa siirtää tai muuttaa ennestään olemassa olevien nodejen asettelua Uuden noden geometrinen väistö ei saa aiheuttaa päällekkäisyyttä muiden näkyvien projektioinstanssien nodejen kanssa; niiden sijainteja ei muuteta. 3D-vs-3D: vain todellisten 3D-geometrioiden leikkaus on collision; pelkkä ruutukuvassa päällekkäisyys ei riitä. 2D-nodejen yhteinen takataso ja 3D-nodejen etupuolinen sijoitus poistavat erillisen 2D–3D-collision-tarkistuksen; 2D–2D ja 3D–3D tarkastetaan omissa geometrisissa tiloissaan.",
          "acceptance_observation": "Hyväksytty kohde → yksi uusi kanoninen Link; tyhjä drop → NodeType-valitsin ja hyväksytty uusi node + Link Myös toisen näkyvän projektioinstanssin node estää uuden noden sijoittamisen sen päälle. 3D-nodet voivat peittää toisensa ruudulla eri Z-syvyyksillä, jos niiden todelliset geometriset muodot eivät leikkaa. Eri ulottuvuuksien esitysten collisionia ei tarkisteta erikseen, koska 2D on yhteinen takataso ja 3D sen etupuolella.",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_link_drop_new_node_position_default_autoalign",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 23, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_new_node_collision_nearest_free",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 24, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_nearest_free_unrestricted_direction",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 25, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_new_node_collision_only_new_node_moves",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 26, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_new_node_collision_scope_all_visible_projections",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 27, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_3d_collision_real_geometry",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 28, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_node_fixed_collision_thickness",
              "original_source_label": "Käyttäjän vastaus kysymykseen 30 (A), 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_node_centered_thin_collision_box",
              "original_source_label": "Käyttäjän kysymys 31 ja tarkennus keskustelussa 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. 15.11.2026 käyttäjän kysymyksen 22 päätös: tyhjään pudotettu uusi Link avaa NodeType-valitsimen.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-006",
          "name": "Luo Entity–Entity Link",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse Entityt",
          "behavior_or_output": "Resolvoi canonical Entity-viitteet",
          "critical_constraints": "Ei occurrence-ID:tä endpointiksi",
          "acceptance_observation": "Link pysyy oikeissa Entityissä",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-007",
          "name": "Luo Entity–Property Link",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse Property-row kohteena",
          "behavior_or_output": "Käytä entity_ref/property_ref",
          "critical_constraints": "Property ei itsenäinen Entity",
          "acceptance_observation": "Endpoint osuu oikeaan omistajaan",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-008",
          "name": "Luo Property–Property Link",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse kaksi row-targetia",
          "behavior_or_output": "Resolvoi molemmat owner-scoped Propertyt",
          "critical_constraints": "Ei yksittäisen property_refin globaalia vastaavuutta",
          "acceptance_observation": "Molemmat endpointit oikein",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-009",
          "name": "Linkin canonical direction",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Linkin luonti",
          "behavior_or_output": "Tallennettava suunta tulee eksplisiittisestä merkityksestä",
          "critical_constraints": "Eleen suunta ei välttämättä sama",
          "acceptance_observation": "CW:n suunta säilyy siirrossa",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-010",
          "name": "Dependency direction",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Luo dependency",
          "behavior_or_output": "Tulkitse provider/dependency → dependent/consumer",
          "critical_constraints": "Animaation/viivan suunta ei muuta semantics",
          "acceptance_observation": "Data ja piirtosuunta johdonmukaisia",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-011",
          "name": "Linkin omistajuus",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse Linkin owner",
          "behavior_or_output": "Määritä owner soveltuvan Rulesetin mukaan",
          "critical_constraints": "parent_ref tai child_ref eivät yksin päätä owneria",
          "acceptance_observation": "tallennettu Link löytyy oikean Entityn Property-listasta",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-012",
          "name": "Linkin poistaminen",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Link Inspector / Delete",
          "behavior_or_output": "Poista kanoninen Link Property",
          "critical_constraints": "Ei vain viivan hide",
          "acceptance_observation": "Kaikki instanssit poistavat sen visualisoinnin",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-013",
          "name": "Linkin rewire: lähde",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_relink_tie_last",
          "trigger_or_input": "Vedä endpoint handle",
          "behavior_or_output": "Muuta valittua endpointia säilyttäen Property identity",
          "critical_constraints": "Auto Align ei poista handlea Hierarkian parent-vaihto tapahtuu vain eksplisiittisen hierarkialinkin Link-muokkauksen kautta, ei node-dragin osumatestin perusteella. Tämä ei anna kaikille Link-luokille parent-merkitystä. Parentin vaihto hierarkia-Linkillä: Auto Align ON → node relative position nollataan, Auto Align sijoittaa sen uuden parentin lähimmälle sivulle; Auto Align OFF / puuttuu → vain relink, noden authored relative position ja muu asettelu säilyvät. Jälkeläisten suhteelliset sijainnit eivät muutu. Auto Align ON -noden parent-relinkissä lähin sivu valitaan noden senhetkisen visuaalisen sijainnin perusteella suhteessa uuteen parentiin ennen relative positionin nollaamista. Pelkkä Linkin kohdeankkuri ei määrää sivua. Auto Align ON -parent-relinkissä node sijoitetaan uuden parentin jo valitun lähimmän sivun sisarusjonon ENSIMMÄISEKSI tai VIIMEISEKSI sen mukaan, kumpaa jonon päätä noden lähtösijainti on lähempänä (käyttäjän päätös kysymykseen 20). Tämä parent-relinkin päätyvalinta ei korvaa node-dragin vapaata väliin sijoittamista. Täsmälleen tasan yhtä lähellä molempia päitä: sijoitetaan VIIMEISEKSI (käyttäjän päätös kysymykseen 21).",
          "acceptance_observation": "Kanoninen Link ref ennallaan",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_parent_changes_only_via_links",
              "original_source_label": "Käyttäjän päätös kysymykseen 17, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_parent_autoalign_conditional",
              "original_source_label": "Käyttäjän täsmennys kysymykseen 18, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_nearest_side_from_relative_location",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 19, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_by_proximity",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 20, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_tie_last",
              "original_source_label": "Käyttäjän päätös kysymykseen 21, 15.11.2026"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-014",
          "name": "Linkin rewire: kohde",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q49",
          "trigger_or_input": "Vedä target endpoint",
          "behavior_or_output": "Päivitä target täsmällisesti",
          "critical_constraints": "Ei delete+create identiteetin vaihtumisella Hierarkian parent-vaihto tapahtuu vain eksplisiittisen hierarkialinkin Link-muokkauksen kautta, ei node-dragin osumatestin perusteella. Tämä ei anna kaikille Link-luokille parent-merkitystä. Parentin vaihto hierarkia-Linkillä: Auto Align ON → node relative position nollataan, Auto Align sijoittaa sen uuden parentin lähimmälle sivulle; Auto Align OFF / puuttuu → vain relink, noden authored relative position ja muu asettelu säilyvät. Jälkeläisten suhteelliset sijainnit eivät muutu. Auto Align ON -noden parent-relinkissä lähin sivu valitaan noden senhetkisen visuaalisen sijainnin perusteella suhteessa uuteen parentiin ennen relative positionin nollaamista. Pelkkä Linkin kohdeankkuri ei määrää sivua. Auto Align ON -parent-relinkissä node sijoitetaan uuden parentin jo valitun lähimmän sivun sisarusjonon ENSIMMÄISEKSI tai VIIMEISEKSI sen mukaan, kumpaa jonon päätä noden lähtösijainti on lähempänä (käyttäjän päätös kysymykseen 20). Tämä parent-relinkin päätyvalinta ei korvaa node-dragin vapaata väliin sijoittamista. Täsmälleen tasan yhtä lähellä molempia päitä: sijoitetaan VIIMEISEKSI (käyttäjän päätös kysymykseen 21). Q49: jos relink antaa uuden parentin aiemmin parentittoman ketjun ylimmälle nodelle, sen parentittomuudesta johtuva automaattinen projektiojuurirooli/listamerkintä poistuu ja ketju liittyy uuden parentin projektioon. Muut Auto Align -säännöt säilyvät. Q50: irtoketjun uuden parentin Link poistaa sen ainoan projektiojuuriroolin ja projektiolistan merkinnän, kun ketju liitetään uuden parentin projektioon; ei ylimääräisiä saman ketjun projektioinstansseja.",
          "acceptance_observation": "Linkin Property ID sama",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_parent_changes_only_via_links",
              "original_source_label": "Käyttäjän päätös kysymykseen 17, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_parent_autoalign_conditional",
              "original_source_label": "Käyttäjän täsmennys kysymykseen 18, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_nearest_side_from_relative_location",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 19, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_by_proximity",
              "original_source_label": "Käyttäjän tarkennus kysymykseen 20, 15.11.2026"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_relink_sibling_end_tie_last",
              "original_source_label": "Käyttäjän päätös kysymykseen 21, 15.11.2026"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-015",
          "name": "Linkin rewire: Property target",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse row/socket",
          "behavior_or_output": "Korvaa täsmällinen owner-scoped endpoint",
          "critical_constraints": "Ei kontekstin katoamista cross-Entity-vaihdossa",
          "acceptance_observation": "Oikean Propertyn viite säilyy",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-016",
          "name": "Linkin rewire: StateBind VALUE",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse eksplisiittinen VALUE-pinta",
          "behavior_or_output": "Kohde visualisoidaan erillisenä",
          "critical_constraints": "VALUE ei uusi kanoninen Property",
          "acceptance_observation": "Endpoint noudattaa sovittua omistavaa Propertyä",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-017",
          "name": "Link batch create",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse monta lähdettä/kohdetta",
          "behavior_or_output": "Luo kanoniset Linkit yhtenä operationa",
          "critical_constraints": "Esivaihe ei tee osittaisia kirjoituksia",
          "acceptance_observation": "Kaikki tai ei mitään",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-018",
          "name": "Batch dependency reassignment",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse useita nodeja ja uusi dependency",
          "behavior_or_output": "Muuta jokaisen valitun riippuvuus eksplisiittisesti",
          "critical_constraints": "Dependency suunta aina canonical",
          "acceptance_observation": "Tuloksena odotetut Linkit",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-019",
          "name": "Multi-link one-to-many",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Luo useita Linkejä yhdestä lähteestä",
          "behavior_or_output": "Sama mekanismi käsittelee fan-out",
          "critical_constraints": "Ei luo turhia kopioita lähteestä",
          "acceptance_observation": "Kaikki kohteet säilyvät",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-019"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-020",
          "name": "Multi-link many-to-one",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Useita lähteitä samaan kohteeseen",
          "behavior_or_output": "Sama routing ja authoring kuin one-to-many",
          "critical_constraints": "Primary routing ei pudota osa linkeistä",
          "acceptance_observation": "Jokainen Link näkyy",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_021",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-021",
          "name": "Cross-projection Link create",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Lähde- ja kohdeinstanssit eri",
          "behavior_or_output": "Luo yksi canonical Link, useat esitysliitteet",
          "critical_constraints": "Projektion raja ei tee uusia Linkejä",
          "acceptance_observation": "Uusi linkki näkyy instanssien välissä",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-021"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_022",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-022",
          "name": "Cross-projection Link follow",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Siirrä jompaa kumpaa projektiota",
          "behavior_or_output": "Päivitä viivan geometria",
          "critical_constraints": "Ei canonical endpoint muutosta",
          "acceptance_observation": "Viiva seuraa molempia",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-022"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_023",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-023",
          "name": "Link snap radius",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Osoitin lähestyy kohdetta",
          "behavior_or_output": "Käytä tiheysadaptiivista hajautusta",
          "critical_constraints": "Ehdokkaiden kilpailu ei kaappaa väärää kohdetta",
          "acceptance_observation": "Oikea snap-kohde löytyy",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-023"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_024",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-024",
          "name": "Estä existing child hijack",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Luo uusi sibling/child link",
          "behavior_or_output": "Vanha direct-child ei saa varastaa new-link snapia",
          "critical_constraints": "Ei väärään valmiiseen lapseen commitia",
          "acceptance_observation": "Uuden kohteen luonti toimii",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-024"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_025",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-025",
          "name": "Link gesture Cancel",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q22_link_drop_create",
          "trigger_or_input": "Esc / eksplisiittinen peruuttaminen kesken Link-gesturen tai NodeType-valinnan.",
          "behavior_or_output": "Palauta state idle ilman uuden noden tai Linkin luomista. Linkin pudotus tyhjään ei sellaisenaan ole Cancel, vaan avaa NodeType-valitsimen.",
          "critical_constraints": "Ei kanonista kirjoitusta ennen luontitoiminnon hyväksyntää.",
          "acceptance_observation": "NodeType-valintaan siirryttäessä ele jatkuu; sen eksplisiittinen peruutus ei luo nodea eikä Linkkiä.",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. 15.11.2026 käyttäjän kysymyksen 22 päätös: tyhjään pudotettu uusi Link avaa NodeType-valitsimen.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-025"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_026",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-026",
          "name": "Pointerup lähdeankkurissa",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Aloita ja päästä lähteeseen",
          "behavior_or_output": "Käsittele käyttäjän ele ilman väärää targettia",
          "critical_constraints": "Ei vahingossa self-linkki",
          "acceptance_observation": "Tila palautuu oikein",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-026"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_027",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-027",
          "name": "Link-eleen vanhentuneen revision estäminen",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Keskeneräiseen Link-/rewire-eleeseen liittyvä CW-revisio vaihtuu tai Source/Reload korvaa sen",
          "behavior_or_output": "Keskeytä vanha Link-/rewire-ele ja poista sen keskeneräinen kohdevalinta. Älä julkaise siihen perustuvaa Linkki- tai Entity-muutosta.",
          "critical_constraints": "Vanhasta intentistä ei synny kanonista Linkkiä, uuden noden puolittaista luontia, Undo-askelta eikä nykyisen CW-revision ylikirjoitusta.",
          "acceptance_observation": "Aloita Link-ele revisiolla N → hyväksy uudempi CW-revisio tai Reload → vanha Drop ei luo Linkkiä eikä Entityä.",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-027"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_REQUIREMENTS",
            "review_basis": "RS-003/011, FI-006/007, LK-001/005/025.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_028",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-028",
          "name": "Linkistä menu/inspector",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Valitse Link",
          "behavior_or_output": "Avaa yksi yhteinen muokkauskonteksti",
          "critical_constraints": "Ei erillisiä toolbar duplicaattipainikkeita",
          "acceptance_observation": "Linkin type, owner ja endpoint näkyvät",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-028"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_029",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-029",
          "name": "Aggregate edge selection",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Yhteenniputettu reuna",
          "behavior_or_output": "Palauta oikeat yksittäiset Link identiteetit",
          "critical_constraints": "Aggregate ei ole canonical Link",
          "acceptance_observation": "Käyttäjä voi valita haluamansa linkin",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-029"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_030",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-030",
          "name": "Per-projection Link attachment",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "Anchor-pisteen vaihtaminen",
          "behavior_or_output": "Tallentaa projection attachment -tilaa",
          "critical_constraints": "Anchorin siirto ei rewire",
          "acceptance_observation": "CW Link unchanged",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-030"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LK_031",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LK-031",
          "name": "Rebuild derived link index",
          "scope": "in_scope",
          "specification_status": "locked_editor_link_semantics",
          "trigger_or_input": "CW snapshot päivittyy",
          "behavior_or_output": "Rakenna editorin linkki-indeksi uudestaan",
          "critical_constraints": "document.links[] johdettu, ei auktoriteetti",
          "acceptance_observation": "Sama Link-lista joka instanssissa",
          "functional_owner": "CanonicalLinkCommands + EndpointResolver + LinkGesture + LinkGeometryAdapter",
          "ui_location": "Canvas anchors / Link Inspector / Selection context",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/canonical_link_backend"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/cross_projection_links"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/2"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/canonical_authoring/rewire_batch"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/development_history_in_this_context/2"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LK",
            "clause_id": "LK-031"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    }
  ]
}
