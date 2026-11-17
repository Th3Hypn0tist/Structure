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
          "name": "Node drag — move projected subtree",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_relink_tie_last",
          "trigger_or_input": "Raahaa projektiosolmua; hyväksy siirto raahauseleen päättyessä.",
          "behavior_or_output": "Raahauksen ajan subtree liikkuu reaaliaikaisena geometriana. Pudotuksessa kirjoitetaan yksi CW-muutos vain vedetyn noden omiin esitystilakenttiin (normaalisti parent-relative position); jälkeläisten paikallisia positioita ei muuteta. Auto Align ON -solmu on raahauksen ajan vapaa ja palautuu pudotuksessa Auto Align -asemointiin. Jos se pudotetaan parentin toiselle sivulle, kyseisen noden eksplisiittisesti muutetut side-/order-tiedot sisältyvät samaan muutokseen. Auto Align ON -noden raahaus näyttää lisäksi reaaliaikaisen insertion-preview:n: sisarusjono tekee tilaa kursorin mukaiseen pudotuskohtaan jo ennen pudotusta. Esc ennen pudotusta peruuttaa koko eleen: palauttaa noden ja sen alihierarkian sekä sisarusten preview-asettelun; CW:hen ei kirjoiteta.",
          "critical_constraints": "Yksi CW-commit vasta eleen lopussa, ei välipisteistä. Jälkeläiset seuraavat parent-transformia. Normaali siirto ei muuta parentia, owneria tai Link-identiteettejä. Sivun vaihto ON-solmun vapaalla dragilla on eksplisiittinen erikoistapaus: se voi muuttaa vain vedetyn noden side/output_anchor- ja mahdollisesti sibling-order-kenttiä; tätä ei saa sekoittaa reparentointiin. 3D CW NodeTypellä ei ole Auto Alignia. Parentittoman root-projektion offsetin tarkka tallennuskenttä edelleen avoin. Insertion-preview ei tee ylimääräisiä CW-kirjoituksia; varsinainen sibling order määräytyy pudotuskohdan mukaan. Esc-keskeytys ei ole hyväksytty muokkaus eikä siten Undo-askel. Parent ei koskaan vaihdu node-dragilla, vaikka node pudotetaan toisen noden päälle; parentin muutos tapahtuu vain eksplisiittisellä hierarkiaa muuttavalla Link-operaatiolla. Parentin vaihdon Auto Align -ehdollinen nollaus/sijoittelu koskee vain eksplisiittistä Link-relink-toimintoa, ei node-dragia. Auto Align ON -noden parent-relinkissä lähin sivu valitaan noden senhetkisen visuaalisen sijainnin perusteella suhteessa uuteen parentiin ennen relative positionin nollaamista. Pelkkä Linkin kohdeankkuri ei määrää sivua. Auto Align ON -parent-relinkissä node sijoitetaan uuden parentin jo valitun lähimmän sivun sisarusjonon ENSIMMÄISEKSI tai VIIMEISEKSI sen mukaan, kumpaa jonon päätä noden lähtösijainti on lähempänä (käyttäjän päätös kysymykseen 20). Tämä parent-relinkin päätyvalinta ei korvaa node-dragin vapaata väliin sijoittamista. Täsmälleen tasan yhtä lähellä molempia päitä: sijoitetaan VIIMEISEKSI (käyttäjän päätös kysymykseen 21).",
          "acceptance_observation": "B ja jälkeläiset liikkuvat drag-previewssä. Pudotuksessa vain B:n oman esitystilan tarvittavat kentät muuttuvat yhdellä CW-revisiolla, D/E local position säilyy. Align ON -solmu snäppää pudotuksen jälkeen oikean sivun align-järjestykseen ja yksi Undo kumoaa koko eleen. Jos ON-node viedään sisarusten väliin, sisarukset väistävät drag-previewssä heti.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Sisarusakselin Auto Align ON",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q23_new_node_at_drop_autoalign_off",
          "trigger_or_input": "Node-local toggle",
          "behavior_or_output": "Node-local Auto Align on ON normaalissa asettelussa: ratkaistaan vain ryhmän sisarusakseli. Käsinraahauksen ajaksi solverin paikkaohjaus väistyy vedetyltä nodelta; pudotuksessa ON-tilainen Auto Align asemoittaa sen uudelleen muiden kohdesivun ON-solmujen joukkoon. Raahattaessa kohderivin sisarusjärjestystä esikatsellaan reaaliaikaisesti ja muut solmut tekevät tilaa kursorin kohdalle; pudotuksen jälkeen ratkaistaan uusi järjestys. Auto Alignin tilapäinen raahausvapautus puretaan Escissä ja alkuperäinen Auto Align ON -asettelu palautuu.",
          "critical_constraints": "Auto Align ei ole projektio-global-toiminto eikä drag automaattisesti kytke ON:ia OFF:ksi. Vain Auto Alignin sisältävät solmut: nykyisessä 3D CW NodeTypessä Auto Alignia ei ole. Ei side-, järjestys- tai positio-committia peruutuksesta. Uuden Auto Align -kykyisen noden oletusarvo on OFF; tämä ON-käytös alkaa vasta kun ON on nodelle erikseen asetettu.",
          "acceptance_observation": "Muut node-paikat pysyvät",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Drag Align ON — vapaa siirto ja uudelleenasettelu",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_parent_changes_only_via_links",
          "trigger_or_input": "Raahaa Auto Align ON -tilassa olevaa 2D/editorin FloatType-nodea; pudota tarvittaessa parentin toiselle sivulle.",
          "behavior_or_output": "Raahauksen ajaksi valittu node vapautuu Auto Align -asettelun ohjauksesta ja sitä voi liikuttaa vapaasti, myös eri sivulle. Pudotuksessa Auto Align aktivoituu jälleen, lippu pysyy ON-tilassa ja node asemoidaan kohdesivun muiden Auto Align -nodejen kanssa. Yksi hyväksytty CW-kirjoitus tehdään pudotuksessa, ei siirron aikana. Pudotuspaikka määrittää sisarusjärjestyksen; kohdesivun rivissä olevat sisarukset väistävät reaaliaikaisesti raahauspreviewssä. Siirrettävä node voidaan sijoittaa myös keskelle olemassa olevaa sisarusjonoa. Live insertion -preview ja rivin väistäminen palautetaan Escissä raahausta edeltävään järjestykseen.",
          "critical_constraints": "Raahauksen aikainen vapaus ei vaihda Auto Alignia OFF-tilaan. Pelkkä node-drag ei muokkaa jälkeläisten paikallispositioita eikä kanonista parent-/owner-identiteettiä. Sivun vaihtuessa vain vedetyn noden tarpeelliset side/output_anchor-/order-/relative-position-esitystilan attribuutit voivat muuttua, yhtenä commitina. Tämä ei koske nykyistä 3D CW NodeTypeä, jolla ei ole Auto Alignia. Sisarusten tilan tekeminen on johdettua asettelugeometriaa, eikä raahausaikana synny CW-committeja. Auto Align OFF -kiinteiden ankkureiden omia authored-koordinaatteja ei siirretä automaattisesti. Preview ei saa muuttaa pysyviä sibling order -arvoja. Parent ei koskaan vaihdu node-dragilla, vaikka node pudotetaan toisen noden päälle; parentin muutos tapahtuu vain eksplisiittisellä hierarkiaa muuttavalla Link-operaatiolla.",
          "acceptance_observation": "Sisarukset tekevät tilaa jo raahauksen aikana, ja pudotuksen jälkeinen järjestys vastaa previewtä. Auto Align pysyy ON; yksi commit lopussa.",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "No-overlap spacing",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_drag_escape_cancel",
          "trigger_or_input": "Lisää/sijoita sibling",
          "behavior_or_output": "Vältä solmujen päällekkäisyys määritellyssä ratkaisuakselissa Auto Align ON -noden insertion-preview tuottaa rivin väistämisanimaation/siirtymän niin, että tulossijainnille on tilaa jo vedon aikana. Esc palauttaa siblingien raahauksen aikaiset väistämissijainnit alkuperäiseen näkymään.",
          "critical_constraints": "Fixed anchor -node huomioitava. Ei siblingien sijaintiarvojen kirjoituksia.",
          "acceptance_observation": "Solmut eivät törmää päällekkäin",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Layout handle per parent side",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Parentin lapsijoukko",
          "behavior_or_output": "Näytä yksi kahva jokaiselle parent+side -joukolle",
          "critical_constraints": "Identiteetti projection_ref + parent_ref + side",
          "acceptance_observation": "Kahva kohdistuu oikeaan lapsijoukkoon",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-08",
            "status": "current_semantics_present_storage_detail_open",
            "source": "Structure 2D Editor 1.7.0 / Interaction 1.16.0",
            "remark": "One layout handle per parent-side group; do not invent physical persistence fields."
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
          "name": "Layout handle drag",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Vedä kahvaa",
          "behavior_or_output": "Siirrä koko child group descendantteineen",
          "critical_constraints": "Muutos child_group_position, ei CW",
          "acceptance_observation": "Kaikki lapset liikkuvat yhdessä",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-08",
            "status": "current_semantics_present_storage_detail_open",
            "source": "Structure 2D Editor 1.7.0 / Interaction 1.16.0",
            "remark": "child_group_position translation is nonsemantic projection geometry; physical storage field still subject to confirmed contract."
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
          "name": "Fixed Anchor spacing",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Auto Align/joukko muutos",
          "behavior_or_output": "Pidä OFF-ankkurit kiinteinä spacingissä",
          "critical_constraints": "Ei irroteta sisarusjärjestyksestä",
          "acceptance_observation": "Fixed node ei liiku itsestään",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Spanning forest layout ownership",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "DAG/multi-parent",
          "behavior_or_output": "Määritä asettelun omistus ilman kaikkien Linkien poistamista",
          "critical_constraints": "Route edelleen kaikki primary Linkit",
          "acceptance_observation": "Many-to-one reitit säilyvät",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Anchor geometry updates",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Node drag/sibling align",
          "behavior_or_output": "Päivitä kytkentäpisteet lähimpään soveltuvaan paikkaan",
          "critical_constraints": "Ei semantic rewire",
          "acceptance_observation": "Viivat seuraavat geometriaa",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
          "name": "Group layout preset persistenssi",
          "scope": "in_scope",
          "specification_status": "locked_layout_and_ui_principles",
          "trigger_or_input": "Tallenna/avaa työtila",
          "behavior_or_output": "Palauta per parent side asetukset",
          "critical_constraints": "Ei muokkaa Entityn Prop:tä",
          "acceptance_observation": "Samat sijainnit palautuvat",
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
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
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
    }
  ]
}
