{
  "id": "#CTRCT:Structure:EN",
  "name": "Entity- ja Node-editointi — Requirements contract",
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
          "#ABS:Structure:EN"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-001",
          "name": "Luo Entity",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q32_shared_2d_backplane_3d_front",
          "trigger_or_input": "Canvas / Add tai uuden Linkin pudotus tyhjään ja NodeType-valitsimen kautta hyväksytty luonti.",
          "behavior_or_output": "Luo kanoninen Entity annetuilla eksplisiittisillä kentillä Link-gesturen tyhjään kohtaan pudotuksesta tehtävässä hyväksytyssä luontipolussa uusi Entity sijoittuu täsmälleen pudotuskohtaan, eikä Auto Alignia tukeva uusi node ole aluksi Auto Align ON -tilassa. Jos pudotuskohtaan sijoittaminen aiheuttaisi päällekkäisyyden toisen noden kanssa, uusi node sijoitetaan lähimpään vapaaseen paikkaan. Päällekkäisyystilanteen vapaan paikan haku on suunnasta riippumaton: uusi node voidaan sijoittaa myös parentin toiselle puolelle, jos lähin vapaa paikka on siellä. Jos uusi node joutuu väistämään geometrista päällekkäisyyttä, vain uuden noden paikka muuttuu; ennestään olemassa olevat nodet pysyvät paikoillaan Päällekkäisyyttä tarkastetaan kaikkien näkyvien, samaa geometrisesti mahdollista törmäystilaa käyttävien projektioiden nodien välillä; yhteisen 2D-takatason ja 3D-etualan välistä erillistä collision-testiä ei tarvita.",
          "critical_constraints": "Ei NodeType-arvausta geometriasta Kun luotava Entity on model-tason päänode/root, käyttäjä antaa sen #-alkuisen tunnisteen luontitoiminnossa ennen tallennusta; automaattista root-ID:tä ei generoida. Link-drop-oikopolussa pudotuspaikan mukaan ei valita NodeTypeä eikä aloiteta automaattista sisarusrivin asettelua. Sijoituksen väistö on vain geometriaa; ei päättele NodeTypeä, LinkTypeä eikä parentia. Collision-väistö EI saa siirtää tai muuttaa ennestään olemassa olevien nodejen asettelua Uuden noden geometrinen väistö ei saa aiheuttaa päällekkäisyyttä muiden näkyvien projektioinstanssien nodejen kanssa; niiden sijainteja ei muuteta. 3D-vs-3D: vain todellisten 3D-geometrioiden leikkaus on collision; pelkkä ruutukuvassa päällekkäisyys ei riitä. 2D-nodejen yhteinen takataso ja 3D-nodejen etupuolinen sijoitus poistavat erillisen 2D–3D-collision-tarkistuksen; 2D–2D ja 3D–3D tarkastetaan omissa geometrisissa tiloissaan.",
          "acceptance_observation": "Uusi Entity näkyy saman CW:n projektioissa Model-tason päänoden luonnissa tunniste kysytään heti; sama koskee toista ja myöhempiä model-tason päänodeja. Jos pudotuskohta on jo varattu, uusi node sijoitetaan lähimpään vapaaseen sijaintiin Myös toisen näkyvän projektioinstanssin node estää uuden noden sijoittamisen sen päälle. 3D-nodet voivat peittää toisensa ruudulla eri Z-syvyyksillä, jos niiden todelliset geometriset muodot eivät leikkaa. Eri ulottuvuuksien esitysten collisionia ei tarkisteta erikseen, koska 2D on yhteinen takataso ja 3D sen etupuolella.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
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
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. 15.11.2026 käyttäjän tarkennus: root-ID määritetään käsin luontivaiheessa. 15.11.2026 käyttäjän kysymyksen 22 päätös: tyhjään pudotettu uusi Link avaa NodeType-valitsimen.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-002",
          "name": "Luo lapsi ankkurista",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q32_shared_2d_backplane_3d_front",
          "trigger_or_input": "Drag Add/Link anchor tyhjään scene-kohtaan → NodeType-valitsin.",
          "behavior_or_output": "Pudotus avaa NodeType-valitsimen; valitusta NodeTypestä luodaan uusi Entity ja siihen aloitetun Link-gesturen Link, kun käyttäjä hyväksyy luontitoiminnon. Uusi node sijoittuu tyhjään pudotuskoordinaattiin, jos siinä on tilaa, tai päällekkäisyystilanteessa lähimpään vapaaseen sijaintiin; Auto Align -ominaisuuden omaavan uuden noden oletustila on OFF. Jos uusi node joutuu väistämään geometrista päällekkäisyyttä, vain uuden noden paikka muuttuu; ennestään olemassa olevat nodet pysyvät paikoillaan Päällekkäisyyttä tarkastetaan kaikkien näkyvien, samaa geometrisesti mahdollista törmäystilaa käyttävien projektioiden nodien välillä; yhteisen 2D-takatason ja 3D-etualan välistä erillistä collision-testiä ei tarvita.",
          "critical_constraints": "Ei suoraa CW-writeä rendereristä eikä irtonaista, targetitonta Linkkiä. NodeType valitaan eksplisiittisesti; parent-semantiikka vain soveltuvasta LinkType-säännöstä. Ei automaattista Auto Align -asettelua uuden noden luontivaiheessa. Jos täsmällinen pudotuskohta aiheuttaisi geometrista päällekkäisyyttä, sijoita uusi node lähimpään vapaaseen paikkaan. Lähimmän vapaan paikan haku EI ole sidottu alkuperäiseen parent-sivuun; myös toinen puoli sallitaan, jos siellä on geometrisesti lähin vapaa paikka. Collision-väistö EI saa siirtää tai muuttaa ennestään olemassa olevien nodejen asettelua Uuden noden geometrinen väistö ei saa aiheuttaa päällekkäisyyttä muiden näkyvien projektioinstanssien nodejen kanssa; niiden sijainteja ei muuteta. 3D-vs-3D: vain todellisten 3D-geometrioiden leikkaus on collision; pelkkä ruutukuvassa päällekkäisyys ei riitä. 2D-nodejen yhteinen takataso ja 3D-nodejen etupuolinen sijoitus poistavat erillisen 2D–3D-collision-tarkistuksen; 2D–2D ja 3D–3D tarkastetaan omissa geometrisissa tiloissaan.",
          "acceptance_observation": "Tyhjään vedetty Link avaa NodeType-valinnan; hyväksytty toiminto lisää uuden Entityn ja Linkin yhtenä CW-muutoksena. Luotu node näkyy pudotuskohdassa, jos se on vapaa, tai lähimmässä vapaassa sijainnissa, jos pudotuskohta on varattu; Auto Align -kykyisellä nodella OFF on oletusarvo Myös toisen näkyvän projektioinstanssin node estää uuden noden sijoittamisen sen päälle. 3D-nodet voivat peittää toisensa ruudulla eri Z-syvyyksillä, jos niiden todelliset geometriset muodot eivät leikkaa. Eri ulottuvuuksien esitysten collisionia ei tarkisteta erikseen, koska 2D on yhteinen takataso ja 3D sen etupuolella.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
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
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-003",
          "name": "Luo itsenäinen Entity",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Canvas Add tyhjään",
          "behavior_or_output": "Luo ilman oletettuja suhteita ellei käyttäjä valitse",
          "critical_constraints": "Ei automaattisia semanttisia linkkejä Kun luotava Entity on model-tason päänode/root, käyttäjä antaa sen #-alkuisen tunnisteen luontitoiminnossa ennen tallennusta; automaattista root-ID:tä ei generoida.",
          "acceptance_observation": "Uusi Entity pysyy itsenäisenä Model-tason päänoden luonnissa tunniste kysytään heti; sama koskee toista ja myöhempiä model-tason päänodeja.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. 15.11.2026 käyttäjän tarkennus: root-ID määritetään käsin luontivaiheessa.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-004",
          "name": "Nimeä Entity",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q55_inspector_rename",
          "trigger_or_input": "Entity Inspector / rename field",
          "behavior_or_output": "Päivitä nimen kirjoitus",
          "critical_constraints": "Nimi ei ole kanoninen identiteetti; noden (myös labelin) kaksoisklikkaus tekee Centerin, ei rename.",
          "acceptance_observation": "Viitteet eivät katkea",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-07",
            "status": "aligned_with_current_decision",
            "source": "Q55",
            "remark": "Inspector rename; node double click centers, including label."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-005",
          "name": "Muokkaa Entity-tietoja",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Inspector / Edit",
          "behavior_or_output": "Päivitä sallittuja kenttiä",
          "critical_constraints": "Entityn id ja metadata eivät sekoitu",
          "acceptance_observation": "Tallennus vastaa syötettyjä arvoja",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-006",
          "name": "Vaihda tyypin valinta eksplisiittisesti",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Inspector / Type",
          "behavior_or_output": "Käytä olemassa olevaa NodeTypeä",
          "critical_constraints": "Ei uutta NodeTypea ruudun profiilista",
          "acceptance_observation": "Vastaanottava operaatiopolku näyttää sallitut vaihtoehdot",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-007",
          "name": "Kanonisen Entityn poisto sekä irtoketjujen projektioroolit",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q49",
          "trigger_or_input": "Entity Delete tai usean Entityn Delete; aktiivisen projektion tarkastelujuuren poisto tulkitaan valintatilanteen mukaan",
          "behavior_or_output": "Tavallinen Entity Delete poistaa valitun kanonisen Entityn ja sen incident Linkit. Usean Entityn Delete poistaa koko valitun joukon ja sen incident Linkien unionin yhtenä CW-muutoksena. Valitsemattomat jälkeläiset säilyvät; parentin poistosta irronneet parentittomat hierarkiaketjut saavat ylimmistä säilyneistä nodeistaan projektiojuuret samaan sceneen ja projektiolistaan. Yksin valitun aktiivisen tarkastelujuuren Delete on vahvistettava projection-only-poisto, ei kanoninen Entity Delete. Jos tarkastelujuuri on mukana monivalinnassa, Confirm tekee kanonisen koko joukon poiston.",
          "critical_constraints": "Tavallinen Entity Delete ja monivalinta ilman aktiivista tarkastelujuurta eivät vaadi erillistä vahvistusta. Monivalinta, jossa on aktiivinen tarkastelujuuri, vaatii yhden vahvistuksen. Ei valitsemattomien Entityjen rekursiivista poistoa, #-alkuisten kanonisten root-ID:iden automaattista nimeämistä, toista CW-committia incident Linkeille tai toista projektiota samalle säilyvälle ketjulle. Q47–Q49:n vanha rootitonta esitystä koskeva havainto ei anna lupaa luoda näkyvästä ketjusta toista projektiokopiota.",
          "acceptance_observation": "Poista tavallinen parent-Entity: kaikki sen incident Linkit poistuvat atomisesti, jäljelle jäävien irtoketjujen ylimmät näkyvät nodet saavat projektiolistamerkinnän muuttamatta sijaintia tai Entity-ID:tä. Valitse aktiivinen tarkastelujuuri yksin + Delete: Confirm poistaa vain projektioesityksen session ajaksi. Valitse root ja toinen Entity + Delete: Cancel ei muuta mitään, Confirm poistaa valitut Entityt ja incident Linkit yhtenä CW-revisiona; yksi Undo palauttaa kokonaisuuden.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta. Q44: aktiivisen projektion tarkastelujuuri ei seuraa tavallisen Entity-delete-polun sääntöjä; projektion poisto on erillinen vahvistettava esitystoiminto. Q46 monivalinnassa root + muita Entityjä ohittaa root-only-projektion poiston ja vaatii vahvistuksen ennen kaikkien valittujen kanonista poistoa.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-007"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "EN-007/008, BA-003, PR-001/002, Q40–Q52",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-008",
          "name": "Entity-poiston incident Linkien atominen unioni",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q41_q43_q46",
          "trigger_or_input": "Yhden tai useamman kanonisen Entityn hyväksytty Delete",
          "behavior_or_output": "Muodosta kaikkien poistettavien Entityjen incident kanonisten Link Propertyjen unioni ja poista se samassa atomisessa CW-operaatiossa valittujen Entityjen kanssa. Huomioi Endpoint-viittaukset myös owner-scoped Property-kohteisiin silloin, kun niiden omistava Entity poistuu.",
          "critical_constraints": "Samaa Link Propertyä ei poisteta kahdesti, vaikka sen molemmat päät kuuluvat poistettaviin Entityihin. Ei roikkuvia endpoint-viitteitä, valitsemattomien Entityjen cascading deleteä, ylimääräistä Link-kohtaista vahvistusta, erillistä Link-committia tai automaattista Entityn kanonisen ID:n uudelleennimeämistä. Jos root kuuluu monivalintaan, koko operaation hyväksyntä edellyttää yhtä vahvistusta.",
          "acceptance_observation": "Kahden valitun Entityn välinen yksi Link poistetaan vain kerran. Kaikki valittuihin Entityihin tai niiden omistamiin poistuneisiin Propertyihin päättyvät incident Linkit poistuvat; muut Entityt säilyvät. Vahvistuksen Cancel säilyttää koko CW:n; Confirm tuottaa yhden revision ja Undo palauttaa sen yhdellä askeleella.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-008"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "EN-007, LK-007/008/012, BA-003/009, RS-004, Q40–Q49",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-009",
          "name": "Duplicate Entity",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Entity context / Duplicate",
          "behavior_or_output": "Luo uusi Entity uusilla identiteeteillä",
          "critical_constraints": "Ei jaa vanhan canonical id:tä",
          "acceptance_observation": "Kopio ja alkuperäinen erilliset",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-010",
          "name": "Entity Merge — eksplisiittinen survivor ja ristiriitojen preflight",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Valitse vähintään kaksi kanonista Entityä ja käynnistä Merge",
          "behavior_or_output": "Muodosta ennen hyväksyntää esikatselu valituista Entity-identiteeteistä, käyttäjän valitsemasta säilyvästä Entitystä, yhdistettävistä Propertyistä ja Linkeistä sekä kaikista viitteistä, joiden osoite tai kohde muuttuisi. Erottele identtiset ja ristiriitaiset semanttiset Link-/Event-sisällöt sekä owner-scoped Property-id -törmäykset.",
          "critical_constraints": "Survivoria ei arvata nimestä, koordinaatista tai renderöinnistä. Täsmälleen identtinen Link tai Event ei ole automaattinen semanttinen konflikti, mutta omistajasidonnaisia Property-identiteettejä ei saa hiljaisesti sekoittaa tai hävittää. Pienikin semanttinen ero edellyttää eksplisiittistä ratkaisua ennen Mergeä. Ei CW-kirjoitusta preflightissä; unresolved owner-, endpoint-, required_link- tai referenssiristiriidalla ei saa hyväksyä osittaista yhdistämistä.",
          "acceptance_observation": "Valitse A ja B, osoita A survivoriksi: preflight näyttää Property-id -törmäykset, erilliset Link/Event-erot, viittausten muutokset ja tarvittavat päätökset. Pelkkä identtinen Link/Event ei tuota virheellistä konfliktia; ratkaisematon aidosti eri Event tai owner-local id -ristiriita estää commitin.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-010"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "EN-010, EN-011, BA-007, HG-015/016/017, BD-003/004, CCF Property owner-local identity.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-011",
          "name": "Entity Merge — atominen yhdistäminen ja kaikkien viitteiden kohdistus",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Käyttäjä hyväksyy esikatsellun Entity Mergen ja on ratkaissut soveltuvat semanttiset sekä owner-local-ristiriidat",
          "behavior_or_output": "Toteuta hyväksytty yhdistäminen yhtenä kanonisena CW-muutoksena: säilytä käyttäjän valitsema survivor-Entity ja sovita sovitut Propertyt, Linkit sekä Eventit siihen. Päivitä kaikki yhdistettäviin Entityihin ja niiden Propertyihin kohdistuvat kanoniset viitteet täsmällisiin hyväksyttyihin uusiin osoitteisiin. Johdetut projektiot muodostetaan hyväksytyn CW:n perusteella uudelleen.",
          "critical_constraints": "Ei roikkuvia Entity- tai Property-viitteitä, hiljaisia omistajan siirtoja, päättelyä pelkän Link-suunnan perusteella, semanttisesti erilaisten Eventien/Linkkien vaivatonta yhdistämistä tai osittaista CW-committia. Link Propertyn owner/declarer on semanttinen; sen mahdollinen siirtyminen surivorille on eksplisiittisen Merge-hyväksynnän osa, ei automaattinen rewire. Yksi kanoninen survivor-ID; samannimiset Propertyt eri ownereilla ovat eri identiteettejä, kunnes hyväksytty Merge ratkaisee ne.",
          "acceptance_observation": "Merge A+B → A: hyväksytty tulos sisältää yhden survivor-Entityn ja yhden CW-revision, kaikki vanhan B:n ulkoiset endpointit ja owner-local Property-osoitteet on sovitettu hyväksyttyihin kohteisiin, eikä dangling-refejä jää. Virheellinen ristiriita jättää CW:n ennalleen. Undo palauttaa koko yhdistämisen yhtenä käyttäjätoimintona.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-011"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_MERGE_AND_IDENTITY_REQUIREMENTS",
            "review_basis": "EN-010/011, HG-015–017, RS-003/004/008, LK-011/013/014, CCF 2.5/DR 4.4 reference model.",
            "previous_source_wording_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-012",
          "name": "Entityn multi-parent-esitys",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Valitse saman Entityn useita hierarkioita",
          "behavior_or_output": "Näytä yksi canonical Entity useissa reiteissä",
          "critical_constraints": "Ei omistajuuden arvausta parent-linkistä",
          "acceptance_observation": "Entity ID yksi, occurrenceja voi olla monta",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-013",
          "name": "Kanonisen Entityn Node Drag ja erillinen esitysasettelu",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Käyttäjä raahaa kanonista Node-occurrencea tai muuttaa erillistä projektioesityksen layoutia",
          "behavior_or_output": "Kanonisen noden drag liikuttaa siihen liittyvää näkyvää subtree-geometriaa esikatselussa; hyväksytty Drop päivittää yhden raahatun Entityn parent-relative Transformin yhdessä CW-revisiossa. ProjectionSpaceen kuuluva esityskohtainen sijoittelu kohdistuu erilliseen esitystilaan, ei kanoniseen Entityyn.",
          "critical_constraints": "Node drag ei päättele parentia osumasta toiseen nodeen, muuta Linkin directionia/owneria eikä kirjoita jälkeläisten paikallisia Transformeja. Esc peruu previewn ilman CW-committia ja Undo-askelta. Kanoninen Node Transform ja ProjectionSpace-offset eivät ole sama tallennuskohde.",
          "acceptance_observation": "Raahaa sisäistä nodea: sen näkyvä subtree liikkuu; Drop tuottaa yhden CW-revision raahatulle Entitylle, ja jälkeläisten paikalliset Transformit säilyvät. Esc ei kirjoita CW:tä. Projektioesityksen offsetin muutos ei ole kanoninen node-drag.",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-013"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_CURRENT_USER_DECISIONS",
            "basis": "LY-001, HG-019, PR-013/016, RS-012, Q13/Q16",
            "historical_wording_preserved_in_doc": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-014",
          "name": "Entity context -valikko",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Right-click/tap context",
          "behavior_or_output": "Näytä vain kyseiseen Entityyn liittyvät operaatiot",
          "critical_constraints": "Geneerinen WebGUI menu ei tunne semantiikkaa",
          "acceptance_observation": "Valitut toiminnot kohdistuvat oikeaan ID:hen",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_EN_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "EN-015",
          "name": "Batch Entity actions",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Multi-select + context action",
          "behavior_or_output": "Tee sovitut toiminnot valintajoukolle",
          "critical_constraints": "Per-operation atomicity ja etukäteiskattavuus",
          "acceptance_observation": "Kaikki hyväksytään tai käyttäjälle kerrotaan epäonnistumisesta",
          "functional_owner": "EditorCommands + CWModelStore",
          "ui_location": "Canvas context menu + Entity Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/3"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/7"
            },
            {
              "source": "Structure_dc-temp_Clean_Rebuild_Plan_v1.1.0.json",
              "json_pointer": "/function_owner_acceptance_matrix_seed/5"
            },
            {
              "source": "Structure_handover_2026-11-15_v1.0.0(1).json",
              "json_pointer": "/locked_architecture_and_invariants"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:EN",
            "clause_id": "EN-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_EN_010_TO_EN_011",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_010"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_EN_011",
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
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_011"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_EN_008_TO_EN_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_004_TO_EN_007",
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
          "entity_ref": "#CTRCT:Structure:EN",
          "property_ref": "REQ_EN_007"
        },
        "properties": {}
      }
    }
  ]
}
