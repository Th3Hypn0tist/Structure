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
          "name": "Poista Entity",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q49",
          "trigger_or_input": "Entity context / Delete; usean Entityn Selection + Delete",
          "behavior_or_output": "Yksi Entity: poista se ja siihen liittyvät incident Linkit; valitsemattomat lapset säilyvät parentittomina. Usean Entityn valinta: poista kaikki valitut Entityt ja Linkit yhtenä operaationa; aktiivisen projektion rootin mukanaolo edellyttää vahvistusta. Yksin valitun tarkastelujuuren Delete on erillinen projektio-only poisto. Q47–Q48: irronneen ketjun jo canvaksella olevasta ylimmästä solmusta tulee projektionode; ketju pysyy paikallaan ja listamerkintä lisätään. Vanhat poistetun Entityn root-instanssit säilyvät rootittomina. Q49: jokainen parentittomaksi jäänyt hierarkiaketju saa automaattisesti projektion juuriroolin riippumatta siitä, oliko poistettava Entity projektiojuuri vai ei.",
          "critical_constraints": "Ei rekursiivista valitsemattomien Entityjen poistoa, ei automaattista #-root-uudelleennimeämistä, ei roikkuvia incident Linkkejä. Monivalinnan operaatio on yksi atominen CW-muutos, Undo palauttaa kokonaisuuden. Vahvistuskäytös: 1) tavallinen Entity Delete ilman vahvistusta; 2) monivalinta ilman aktiivisen projektion rootia ilman vahvistusta; 3) root yksin = vahvistettava projection-only-poisto, ei CW-kirjoitusta; 4) root + muita Entityjä = vahvistettava kaikkien valittujen kanoninen poisto (Q46). Q40 säilyy: jäljelle jääneiden Entityjen tunnisteita ei muuteta #-alkuisiksi; projektiojuuri ei ole uusi kanoninen root. Kaikilla jäljelle jäävillä näkyvillä nodeilla on projektioon johtava hierarkiareitti; parentittoman ketjun ylin node toimii projektiojuurena, muttei muutu kanoniseksi #-root-Entityksi.",
          "acceptance_observation": "Monivalinnalla poistettu root R ja toinen Entity: Confirm poistaa valitut sekä incident Linkit atomisesti; aiemmat root-projektiot jäävät rootittomiksi. Irronneet säilyvät ketjut pysyvät paikoillaan ja kunkin ylimmästä säilyneestä nodesta tulee listattu projektionode. Undo palauttaa sekä CW- että projektioroolien muutoksen.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Poista Incident Links",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q41_q43_q46",
          "trigger_or_input": "Entity Delete -komennon osana",
          "behavior_or_output": "Poista samalla operaatiolla kaikki kanoniset Linkit, joiden endpoint osoittaa poistettavaan Entityyn: hierarkia-/parent-viittaukset ja muut Link-luokat kuten Relation, Dependency ja Event. Muut Entityt eivät poistu. Kun useita Entityjä poistetaan, käsitellään niiden incident Linkien unioni yhtenä atomisena muutoksena.",
          "critical_constraints": "Ei dangling Link -viitteitä poistettuun Entityyn; ei alihierarkian cascading deleteä; ei automaattisia uusia #-rooteja; ei toista erillistä commitia. Linkkien poistosta ei synny Entityn Delete-komennon yhteydessä erillistä vahvistusdialogia. Samaa Linkkiä ei poisteta kahdesti, vaikka molemmat päät kuuluvat poistettaviin Entityihin. Q46: monivalinnassa, jossa mukana aktiivisen projektion root, incident Linkit poistetaan vasta vahvistetun koko valintajoukon CW-poiston yhteydessä; ei erillistä lisävahvistusta Linkeille.",
          "acceptance_observation": "Poistetulla Entityllä ei ole jäljelle jääviä incident Linkkejä missään projektiossa. Kaikki muut Entityt säilyvät ja lapsien parent-viittaukset poistuvat. Koko toiminto palautuu yhdellä Undolla. Incident Linkit poistuvat ilman lisävahvistusta. Root + toinen Entity monivalinnassa: Confirm poistaa kaikkien valittujen incident Linkit; Cancel säilyttää ne. Hierarkia-Linkin poiston jälkeen parentittoman ketjun huippu on projektiolistassa myös silloin, kun poistettava ei ollut projection root.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Merge Entities: preflight",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Selection context / Merge",
          "behavior_or_output": "Havaitse kenttien ja relation semanttiset konfliktit",
          "critical_constraints": "Identtinen Link/Event ei automaattisesti konflikti",
          "acceptance_observation": "Käyttäjälle näytetään erot ennen hyväksyntää",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Merge Entities: execute",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Hyväksy Merge",
          "behavior_or_output": "Yhdistä määritelty data ja viitteet",
          "critical_constraints": "Pieni ero Eventissä tai Linkissä voi vaatia ratkaisun",
          "acceptance_observation": "Viitteet ja omistajuudet jäljitettävät",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Entityn sijoittaminen",
          "scope": "in_scope",
          "specification_status": "mixed_locked_historical_requests",
          "trigger_or_input": "Drag node geometrisesti",
          "behavior_or_output": "Päivitä instanssin layout",
          "critical_constraints": "Ei muuta Linkin suuntaa tai owneria",
          "acceptance_observation": "Siirtely ei muuta CW:n semantiikkaa",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
    }
  ]
}
