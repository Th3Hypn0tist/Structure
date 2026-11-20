{
  "id": "#CTRCT:Structure:LY",
  "name": "Node-asettelu, Auto Align ja Layout handle — Requirements contract",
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
          "#ABS:Structure:LY"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-001",
          "name": "Node Drag: kanonisen Transformin yksi commit ja johdettu subtree-preview",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_relink_tie_last",
          "trigger_or_input": "Raahaa kanonista Node-occurrencea; pudota Dropilla tai peru Escillä",
          "behavior_or_output": "Näytä raahatun noden ja sen alihierarkian siirtyminen reaaliaikaisena geometriana. Dropissa hyväksy yksi CW-muutos raahatun noden parent-relative Transformille sekä vain kyseisen noden mahdollisesti eksplisiittisesti muuttuneille side/order-arvoille. Auto Align ON -tilassa node liikkuu dragin aikana vapaasti, sisarukset tekevät sille tilaa live insertion -esikatselussa, ja Dropin jälkeen node asettuu kohdesivun Auto Align -järjestykseen ON-tilan säilyessä. Esc palauttaa raahatun noden, jälkeläiset ja sisarusten previewn ennalleen.",
          "critical_constraints": "Yksi CW-commit vasta hyväksytyssä Dropissa; ei välipisteiden committeja, ei jälkeläisten authored local Transformien muutoksia eikä muiden sisarusten preview-paikkojen CW-kirjoituksia. Node Drag ei vaihda parentia toisen noden päälle pudotettaessa. Auto Align ON -dragissa sallitaan saman parentin sisällä sivun ja insertion-orderin muutos; Link-relinkin uuden parentin ensimmäinen/viimeinen -sääntö on eri operaatio. 3D:n nykyisessä CW NodeTypessä ei ole Auto Alignia. Derived layout ja ProjectionSpace eivät muutu kanonisiksi Entity Transformeiksi pelkän esikatselun perusteella; root-Transformin ja projektio-offsetin operaatioita ei pidä sekoittaa.",
          "acceptance_observation": "Node B:n drag liikuttaa B:tä ja sen jälkeläisiä; Drop kirjoittaa yhden CW-revision vain B:n authored Transformille ja tarpeellisille B:n side/order-arvoille. Jälkeläisten local Transformit säilyvät. ON-node voidaan previewssä sijoittaa sisarusten väliin ja rivi väistää jo raahattaessa. Esc palauttaa kaiken eikä luo CW-revisiota tai Undo-askelta.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_node_drag_single_commit_relative_position",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 13 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_auto_align_drag_live_sibling_insertion",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 15 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_drag_escape_cancel",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 16 nykyisessä keskustelussa 2026-11-15"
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
          "comment": "Käyttäjän 15.11. vahvistama yksi yhtenäinen hierarkkinen drag-ele; ei uutta modetarkennusta. Aiempi ristiriitatulkinta korjattu.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-001"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "17.11 catalog Q13–Q17; LY-001/002/006/007, HG-019, EN-013, RS-012, FI-009.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-002",
          "name": "Node-local Auto Align ON: sisarusakseli ja esikatselun elinkaari",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q23_new_node_at_drop_autoalign_off",
          "trigger_or_input": "Auto Alignia tukevan noden oma ON-asetus, sen drag tai saman parent-side -sisarusjoukon asettelumuutos",
          "behavior_or_output": "Ratkaise vain kohdesivun sisarusakselin johdettu layout. Dragissa vain vedetty ON-node vapautuu tilapäisesti Auto Align -paikkasäännöstä; sen kursorin sijainnin mukainen insertion-preview liikuttaa muita sisaruksia esityksellisesti. Dropissa sijoita vedetty node samaan vanhaan parentiin kuuluvan valitun sivun järjestykseen ja pidä Auto Align ON. Esc palauttaa edellisen esitysjärjestyksen ja -paikat.",
          "critical_constraints": "Auto Align on node-local, ei projektio-global. Sisarusten johdetut reflow-sijainnit eivät ole niiden authored Transformien CW-kirjoituksia. Uuden Auto Align -kykyisen noden oletusarvo on OFF; ON-käytös vaatii nodelle asetetun ON-tilan. Nykyinen 3D CW NodeType ei sisällä Auto Alignia. Drag ei tee parent-relinkkiä, eikä Esc luo revisiota tai Undo-askelta.",
          "acceptance_observation": "ON-noden raahaus A:n ja B:n väliin siirtää sisaruksia jo previewssä; Drop tuottaa yhden hyväksytyn dragged-node-muutoksen ja säilyttää ON-tilan. Esc palauttaa alkuperäiset paikat eikä muuta yhdenkään sisaruksen kanonista Transformia.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_auto_align_drag_live_sibling_insertion",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 15 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_drag_escape_cancel",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 16 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_link_drop_new_node_position_default_autoalign",
              "original_source_label": "Käyttäjän suora päätös kysymykseen 23, 15.11.2026"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-002"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "Q14–Q17; LY-001/002/006/007; Core LAYOUT_PROJECTION_ONLY.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-003",
          "name": "Top/bottom Auto Align",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Parent child side top/bottom",
          "behavior_or_output": "Ratkaise x-koordinaattien spacing",
          "critical_constraints": "Y pysyy käyttäjän authoroimana",
          "acceptance_observation": "Sisarukset tasaantuvat vaakasuunnassa",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-004",
          "name": "Left/right Auto Align",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Parent child side left/right",
          "behavior_or_output": "Ratkaise y-koordinaattien spacing",
          "critical_constraints": "X pysyy käyttäjän authoroimana",
          "acceptance_observation": "Sisarukset tasaantuvat pystysuunnassa",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-005",
          "name": "Auto Align OFF",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q32_shared_2d_backplane_3d_front",
          "trigger_or_input": "Node-local toggle pois",
          "behavior_or_output": "Säilytä authored fixed anchor -koordinaatti Uusi Auto Align -kykyinen node alkaa tässä OFF-tilassa, myös kun se syntyy Linkin pudotuksesta tyhjään scene-alueeseen. Jos uuden noden luontipudotus menisi toisen noden päälle, geometrinen sijoittelu hakee lähimmän vapaan sijainnin Auto Align OFF -tilaa muuttamatta. Hakusuunta on vapaa, myös parentin toiselle puolelle; Auto Align pysyy OFF-tilassa. Jos uusi node joutuu väistämään geometrista päällekkäisyyttä, vain uuden noden paikka muuttuu; ennestään olemassa olevat nodet pysyvät paikoillaan Saman geometrisen kerroksen eri näkyvien projektioiden väliset päällekkäisyydet tarkistetaan; yhteisen 2D-takatason ja 3D-etualan välistä erillistä collision-testiä ei tarvita.",
          "critical_constraints": "Node pysyy samassa sisarusjärjestyksessä, ei uutta split groupia Uuden noden täsmällistä pudotuskoordinaattia ei korvata automaattisella Align-sijoittelulla. Päällekkäisyyden välttäminen ei tarkoita automaattista Auto Align ON -aktivointia. Collision-väistö EI saa siirtää tai muuttaa ennestään olemassa olevien nodejen asettelua Uuden noden geometrinen väistö ei saa aiheuttaa päällekkäisyyttä muiden näkyvien projektioinstanssien nodejen kanssa; niiden sijainteja ei muuteta. 2D on yhteisellä takatasolla ja 3D sen edessä; erillistä niiden välistä collision-testiä ei tehdä.",
          "acceptance_observation": "Aiempi layout ei muutu perusteetta Linkin tyhjästä pudotuksesta luotu Auto Align -kykyinen node säilyy alkutilassa OFF Myös toisen näkyvän projektioinstanssin node estää uuden noden sijoittamisen sen päälle.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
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
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-006",
          "name": "Auto Align ON -drag: vapaa puoli ja live insertion",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_parent_changes_only_via_links",
          "trigger_or_input": "Auto Align ON -tilaisen, ominaisuutta tukevan noden Drag/Drop/Esc",
          "behavior_or_output": "Vapauta vedetty node dragin ajaksi Auto Align -asettelun ohjauksesta. Salli kursorin mukainen siirto myös parentin toiselle sivulle ja sisarusten väliin; sisarusjono tekee reaaliaikaisesti tilaa. Drop palauttaa Auto Alignin sijoittelun uudelle sivulle/orderille ja kirjaa hyväksytyn vedetyn noden muutoksen yhdellä CW-commitilla. Esc peruu vedetyn noden, alihierarkian ja sibling-reflow-esikatselun.",
          "critical_constraints": "Auto Align pysyy ON. Node-dragissa parent ja Link-omistus eivät muutu. Insertion-preview ei tallenna sisarusten sijainteja eikä vaihda niiden canonical identityä. Auto Align OFF -fixed anchor -nodet pysyvät authored paikoillaan. Nykyinen 3D CW NodeType ei tue Auto Alignia. Parentin eksplisiittisen Link-relinkin päätyvalinta (ensimmäinen/viimeinen, tasan viimeinen) ei rajoita tavallisen dragin insertion-paikkaa.",
          "acceptance_observation": "ON-node voi previewssä siirtyä saman parentin sisarusten keskelle tai eri sivulle, ja muut ON-sisarukset väistävät jo ennen Dropia. Yksi Drop tuottaa yhden CW-muutoksen ja Auto Align säilyy ON; Esc palauttaa koko previewn ilman CW-muutosta.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_auto_align_drag_live_sibling_insertion",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 15 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_drag_escape_cancel",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 16 nykyisessä keskustelussa 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_parent_changes_only_via_links",
              "original_source_label": "Käyttäjän päätös kysymykseen 17, 15.11.2026"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-006"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "Q14–Q17, Q20–Q21; LY-002/006/007; LK-013/014.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-007",
          "name": "Auto Align -rivin väistämispreview ja törmäyksettömyys",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_drag_escape_cancel",
          "trigger_or_input": "Auto Align ON -noden insertion-drag tai kyseisen sisarusjoukon geometrinen uudelleenratkaisu",
          "behavior_or_output": "Muodosta kohdesivun sisarusjonoon kursorin osoittama tila raahattavalle nodelle ennen pudotusta. Johdetut sisaruspaikat siirtyvät esikatselussa niin, että sijoitusväli näkyy ja ON-sisarusten geometria ei asetu päällekkäin; Esc palauttaa alkuperäisen preview-geometrian.",
          "critical_constraints": "Auto Align OFF -nodet huomioidaan kiinteinä authored ankkureina, joiden koordinaatteja ei kirjoiteta uudelleen. Preview ei tallenna sisarusten local Transformeja eikä muodosta ylimääräisiä CW-revisioita. Täsmällistä hysteresis-/hitbox-kynnystä ei lukita tällä vaatimuksella.",
          "acceptance_observation": "A, B, C -rivin väliin raahattu D saa näkyvän tilan jo dragissa; ON-sisarukset väistävät, OFF-fixed anchor ei kirjoitu uudelleen. Esc palauttaa aiemman esityksen, eikä CW-muutos synny.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_auto_align_drag_live_sibling_insertion",
              "original_source_label": "Käyttäjän suora vastaus kysymykseen 15 nykyisessä keskustelussa 2026-11-15"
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
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-007"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "Q15–Q16; LY-002/005/006/007.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-008",
          "name": "Yksi Layout handle per parentin projektio- ja sivuryhmä",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Projektiossa on näkyviä saman parentin samaan sideen kuuluvia lapsia",
          "behavior_or_output": "Näytä yksi erillinen Layout handle kullekin projektion, parent-refin ja side-arvon muodostamalle lapsiryhmälle ja kohdista sen valinta vain kyseiseen ryhmään.",
          "critical_constraints": "Handle-identiteetin konteksti on (projection_ref, parent_ref, side). Se ei ole uusi Entity tai Link. Handle ei saa sekoittaa eri parentien, eri sivujen tai eri projektioiden geometrioita. Fyysistä ProjectionSpace-tallennusavainta ei päätellä handle-identiteetistä.",
          "acceptance_observation": "Kahden eri parentin saman sivun lapsilla on erilliset handle-kohteet; saman parentin eri puolen handle liikuttaa tai avaa asetukset vain oikealle lapsiryhmälle.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-008"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-08",
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "source": "Structure 2D Editor 1.7.0 / Interaction 1.16.0",
            "remark": "One layout handle per parent-side group; do not invent physical persistence fields.",
            "review_basis": "LY-008/009/010; 2D Editor CW 1.7.0 / Interaction CW 1.16.0; ProjectionSpace correction.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-009",
          "name": "Layout handle Drag: child-group-position vain ProjectionSpaceen",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Raahaa (projection_ref, parent_ref, side) -ryhmän Layout handlea",
          "behavior_or_output": "Siirrä kyseisen sivuryhmän kaikkien lasten ja niiden johdettujen jälkeläisten näkyvää geometriaa yhtenä esitysryhmänä muuttamalla käyttäjän ProjectionSpaceen kuuluvaa child_group_position-esitystilaa.",
          "critical_constraints": "Handle Drag ei muuta CW:n kanonisia Entityjä, Node Transformeja, hierarkia-Linkkejä, sibling-orderia tai muiden sivuryhmien omistamaa esitystilaa. Ei sama operaatio kuin kanoninen Node Drag. Fyysistä serialisointikenttää tai erillistä undo-persistenssikäytäntöä ei päätellä tästä vaatimuksesta.",
          "acceptance_observation": "Vedä yhden parentin vasemman puolen handlea: kyseinen lapsiryhmä jälkeläisineen liikkuu visuaalisesti; muut ryhmät eivät siirry ja CW:n Entity/Property/Link/Transform-diff on tyhjä.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-009"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-08",
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "source": "Structure 2D Editor 1.7.0 / Interaction 1.16.0",
            "remark": "child_group_position translation is nonsemantic projection geometry; physical storage field still subject to confirmed contract.",
            "review_basis": "LY-008/009/019, Core LAYOUT_PROJECTION_ONLY, FI-009, PR-019.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-010",
          "name": "Layout handle double click",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles_q55_preserved",
          "trigger_or_input": "Kaksoisklikkaa kahvaa",
          "behavior_or_output": "Avaa yhteinen settings context menu",
          "critical_constraints": "Ei uutta erityisdialogia. Layout handle on erillinen osumakohde; Q55:n noden kaksoisklikkaus = Center ei korvaa handle-kaksoisklikkauksen asetustoimintoa.",
          "acceptance_observation": "Settings oikein kohdennettu",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-011",
          "name": "Child group layout: top_down_horizontal",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Valitse asettelutapa",
          "behavior_or_output": "Horisontaalinen lineaarinen lista",
          "critical_constraints": "Vain esitystilan asetus",
          "acceptance_observation": "Layout vastaa valittua tapaa",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-012",
          "name": "Child group layout: left_right_vertical",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Valitse asettelutapa",
          "behavior_or_output": "Vertikaalinen lineaarinen lista",
          "critical_constraints": "Vain esitystilan asetus",
          "acceptance_observation": "Sijoitus vastaa asetusta",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-013",
          "name": "Child group layout: top_down_array",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Valitse asettelutapa",
          "behavior_or_output": "Täytä saraketta ensin ja siirry seuraavaan",
          "critical_constraints": "Array width soveltuu",
          "acceptance_observation": "Järjestys deterministinen",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-014",
          "name": "Child group layout: left_right_array",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Valitse asettelutapa",
          "behavior_or_output": "Täytä riviä ensin ja siirry seuraavaan",
          "critical_constraints": "Array width soveltuu",
          "acceptance_observation": "Järjestys deterministinen",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-015",
          "name": "Array width",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Array-asettelun parametri",
          "behavior_or_output": "Suurin näkyvä node-määrä rivillä",
          "critical_constraints": "Ei näkyvissä lineaarisissa moodeissa",
          "acceptance_observation": "Rivitys oikea",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-016",
          "name": "Auto Align OFF: kiinteä authored anchor sisarusasettelussa",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Auto Align -ryhmän sibling-spacing muuttuu tai ON-node siirtyy insertion-previewssä",
          "behavior_or_output": "Käsittele Auto Align OFF -nodet kiinteinä authored anchor -paikkoina sisarusjoukon asettelun ratkaisussa. Auto Align ON -sisarusten johdettu geometria väistää tarpeen mukaan muuttamatta OFF-noden authored sijaintia.",
          "critical_constraints": "OFF-node pysyy saman parentin sisarusjärjestyksessä; sen sijaintia ei siirretä automaattisella sibling-reflow'lla. Tämä ei estä käyttäjän erikseen hyväksymää OFF-noden omaa kanonista Node Drag -toimintoa. Törmäys- ja spacing-sääntö ei päätä Link- tai parent-semanttiikkaa.",
          "acceptance_observation": "ON-nodea raahattaessa OFF-fixed anchor pysyy paikallaan ennen Dropia ja sen jälkeen; käyttäjän erikseen raahaama OFF-node kuitenkin noudattaa kanonisen Node Dragin hyväksymissääntöä.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-016"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "LY-005/007/016, Q13–Q17.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-017",
          "name": "DAG- ja multi-parent-näkymän layout-omistus erillään Linkeistä",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Samalla kanonisella Entityllä on useita hierarkia- tai soveltuvia reittiesityksiä",
          "behavior_or_output": "Muodosta layoutia varten johdettu reittien/asettelun käsittely siten, että kanonisen Entityn identiteetti säilyy yhtenä ja kaikki eksplisiittiset semanttiset Linkit säilyvät esityksen reititettävissä.",
          "critical_constraints": "Layout-polun tai esityksellisen sijoitusomistajan valinta ei yksin muuta kanonista Linkin owneria, endpointteja, parent-semanttiikkaa tai Entity-identiteettiä. Spanning forest -asetteluratkaisu ei saa poistaa ylimääräisinä pidettyjä kanonisia Linkkejä. Täsmällistä asettelun omistusvalinta-algoritmia ei päätellä tästä toiminnallisesta rajauksesta.",
          "acceptance_observation": "DAG:n sama kanoninen Entity näkyy oikein useissa soveltuvissa reiteissä, mutta sen identiteetti säilyy yhtenä; kaikki primary Linkit ovat edelleen esitettävissä ja CW:n semantiikka muuttumaton.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-017"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "LY-017, EN-012, LK-011/021, PR-001, Q50.",
            "original_record_retained_in_DOC": true,
            "current_release_2026_11_20": {
              "task": "C-04",
              "status": "ENGINEERING_CONTRACT_RESOLUTION_FOR_CURRENT_RELEASE",
              "decision_basis": "Source-grounded in existing current-scope CTRCT requirements; no new Ruleset, identity or Link",
              "summary": "Layout ownership stays derived and separate from route membership",
              "constraint": "An implementation may use a spanning forest only to organize derived layout geometry; it must retain/render all explicitly eligible hierarchy Links and must not change canonical parent ownership or active route semantics.",
              "open_detail": "The precise geometric placement policy does not have to be fixed during CTRCT. It can be defined within #LOGIC as presentation behavior so long as the above invariants hold.",
              "historical_requirement_evidence_preserved_in_DOC": true,
              "runtime_acceptance": "NOT_RUN"
            }
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-018",
          "name": "Johdettujen Link-ankkurien päivitys ilman rewirea",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Node Drag, sibling Auto Align -asettelun muutos tai Layout handle -siirto muuttaa renderöityä geometriaa",
          "behavior_or_output": "Laske näkyvien Linkien renderöintikiinnityspisteet ja reittigeometria uudesta johdetusta Node-/ryhmäsijainnista pitäen sama kanoninen Link Property.",
          "critical_constraints": "Geometrinen attachmentin päivitys ei ole semanttinen endpointin rewire, Link Propertyn omistajan muutos eikä LinkType-muutos. Esityskohtainen tallennettu anchor-muutos kuuluu ProjectionSpaceen; kanoniset endpoint-osoitteet pysyvät.",
          "acceptance_observation": "Drag/Align/handle siirtää kohteita: Link-viivat seuraavat esityksen mukana, mutta CW:n Link Property -owner, parent_ref, child_ref ja direction säilyvät.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-018"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "LY-018, LK-012/030, SC link routing, FI-009.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-019",
          "name": "Per-parent-side Layout-asetusten käyttäjäkohtainen persistenssi",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Käyttäjä hyväksyy lapsiryhmän esitysasetuksen tai avaa kyseisen CW:n ProjectionSpace-tilan",
          "behavior_or_output": "Säilytä ja palauta yhden (projection_ref, parent_ref, side) -ryhmän asettelutapa, soveltuva array width ja child_group_position käyttäjän ProjectionSpace-tilassa täsmällisen CW-identiteetin yhteydessä.",
          "critical_constraints": "Lapsiryhmän johdettu geometry ei muuta kanonisten Entityjen Node Transform -Propertyjä eikä Linkkejä. Renderöijä ei omista pysyvää kilpailevaa tilaa. Saman CW:n duplikointi ei automaattisesti kopioi käyttäjän ProjectionSpace-asetuksia; täsmällistä tallennusavaimen fyysistä skeemaa ei tässä lukita.",
          "acceptance_observation": "Hyväksy ryhmän mode ja offset → avaa saman CW-identiteetin käyttäjän ProjectionSpace uudelleen: asetukset palautuvat oikeaan ryhmään, mutta CW:hen ei tullut semanttista muutosta. Toisen parent-sivuryhmän asetukset pysyvät erillään.",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_ALIGNED_TO_EXISTING_USER_DECISIONS",
            "review_basis": "LY-008/009/011–015/019; PR-019; Core PROJECTIONSPACE_KEY.",
            "original_record_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_LY_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "LY-020",
          "name": "Hierarkian 2D/3D sijoittelu",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Valitse tason dimensio",
          "behavior_or_output": "Layout-adapterin erityisyys rajattu geometriaan",
          "critical_constraints": "StructureTreeä ei projisoida 2D:ksi",
          "acceptance_observation": "Samat canonical refit ilman duplikaatteja",
          "functional_owner": "LayoutPolicy + LayoutHandle + ProjectionState",
          "ui_location": "Canvas layout handles / Projection layout settings",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/editor_direction/child_group_handle"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/auto_align"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/layout_handle"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/layout_handle_and_align"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:LY",
            "clause_id": "LY-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_FI_009_TO_LY_009",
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
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_009"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_PR_019_TO_LY_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:PR",
          "property_ref": "REQ_PR_019"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_019"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LY_009_TO_LY_019",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_009"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_019"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LY_002_TO_LY_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_002"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_LY_006_TO_LY_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SC_011_TO_LY_017",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_011"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:LY",
          "property_ref": "REQ_LY_017"
        },
        "properties": {}
      }
    }
  ]
}
