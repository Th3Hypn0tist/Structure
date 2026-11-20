{
  "id": "#CTRCT:Structure:TO",
  "name": "Topologiat, projektiokielet ja näkyvyys — Requirements contract",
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
          "#ABS:Structure:TO"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-001",
          "name": "StructureTree on 3D-only johdettu esitystopologia",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee StructureTree-topologian tai yrittää vaihtaa sen dimensioon 2D",
          "behavior_or_output": "Näytä StructureTree olemassa olevan kanonisen CW:n perusteella johdettuna 3D-rakenteena yhteisessä scenessä. StructureTreeä ei ole tarjolla 2D-projektiona; muut esitysgrammatiikat ja topologiat voivat tukea 2D:tä.",
          "critical_constraints": "StructureTree on topologia, ei kanoninen link_type_ref eikä 2D-layout-grammar. 2D StructureTree -pyyntö ei saa käynnistää historiallista all_entities-2D-polkua tai muuttaa CW:n kanonista rakennetta. Yksi projektio per parentiton hierarkiaketju säilyy.",
          "acceptance_observation": "StructureTree-valinta antaa 3D-esityksen; 2D-vaihtoehto ei ole StructureTreelle valittavissa. Flowchartin tai Schemantyyppisen 2D-layoutin käyttö ei luo 2D StructureTree -projektiota.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-001"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-001, PR-007/008/009, NF-001, SC-001, Q50.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-002",
          "name": "Muut Link-topologiat",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Topologiavalitsin",
          "behavior_or_output": "Visualisoi haluttu eksplisiittinen relaatiotopologia",
          "critical_constraints": "LinkType-sanasto avoin",
          "acceptance_observation": "Tuntematon sallittu type voidaan esittää ilman kovakoodattua kieltoa",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-003",
          "name": "Eksplisiittinen MEMBERS-jäsenyys hierarkian esityslähteenä",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee MEMBERS-pohjaisen hierarkiaesityksen",
          "behavior_or_output": "Johda näkyvä hierarkia aktiivisen CW-lähteen eksplisiittisistä members-Propertyistä ja niiden member_ref-viitteistä; näytä jäsenyys eikä luo uusia kanonisia Link Propertyjä.",
          "critical_constraints": "MEMBERS on olemassa olevan CW:n eksplisiittistä jäsenyysdataa, ei universaali implisiittinen parent-Link. Esityksen muutos ei kirjoita synteettisiä parent-relaatioita, muuta Entityjen ID:itä tai johda owneria geometryn perusteella.",
          "acceptance_observation": "MEMBERS-esityksessä jäsenet vastaavat CW:n eksplisiittisiä member_ref-viitteitä. Esityksen valinta ja poistaminen eivät muuta CW:n Entity- tai Link-sisältöä.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-003"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-003, CCF structure_tree/model, DR RULESET_MEMBERS, BD-001/005.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-004",
          "name": "Model/all_entities on inventory-esitys, ei kanoninen hierarkia",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä avaa Model- tai all_entities-inventaariokontekstin",
          "behavior_or_output": "Näytä aktiivisen CW:n kanoniset Entityt yhtenä inventory-luettelona, josta kohteisiin voi navigoida rikkomatta niiden kanonista identiteettiä.",
          "critical_constraints": "Inventory ei synnytä MEMBERS-viitteitä eikä synteettistä parent-Linkkiä tai pakotettua 2D StructureTree -asettelua. Luettelo on johdettu eikä uusi kanoninen CW-lähde.",
          "acceptance_observation": "Inventory listaa kanoniset Entity-ID:t ilman uusia Linkkejä; sen avaaminen ei muuta CW:n semanttista diffiä eikä pakota 2D Tree -geometriaa.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-004"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-004, NF-001, BD-001/002, PR-008.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-005",
          "name": "Primary Layout Topology määrää johdetun asettelun",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee projektion Primary Layout Topology -asetuksen",
          "behavior_or_output": "Valitse eksplisiittinen kanonisten suhteiden näkymä, jonka mukaan kyseisen projektion johdettu node-asettelu lasketaan. Muiden näkyvien relaatioiden reititys voidaan näyttää erillisillä Rendered Topology Layers -asetuksilla.",
          "critical_constraints": "Primary Layout Topology ei ole kanoninen LinkType-editori, eikä se muuta CW:n parent/owner/endpoint-suhteita. Primary, Working ja Rendered -topologioita ei yhdistetä samaksi pakotetuksi valinnaksi. Asettelu kuuluu projektion esitystilaan.",
          "acceptance_observation": "Vaihda Primary Layout Topologya ilman kanonista editointia: geometrinen järjestys voi muuttua mutta CW:n Entity-/Link-identiteetit eivät muutu; muut Rendered Layers -valinnat säilyvät.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-005"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-005/006/007, PR-012/019, FI-009, LY-017.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-006",
          "name": "Working Topology erillisen navigointireitin valintana",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee Working Topology -asetuksen, jos kyseinen suunniteltu ohjaus on käytössä",
          "behavior_or_output": "Määritä projektion kulloinkin navigoitava eksplisiittinen relaatio- tai hierarkiareitti riippumatta siitä, mitä topologiaa käytetään Primary Layoutissa ja mitä Link-kerroksia Rendered Topology näyttää.",
          "critical_constraints": "Kyseisen ohjauksen historiallinen määrittely ei ole vahvistettu toteutuspäätös; tämä CTRCT kuvaa suunniteltua erillisyyttä eikä väitä toteutusta valmiiksi. Working Topology ei luo Linkkejä, reparentoi Entityjä tai vaihda CW:n semanttista hierarkiaa. Nuolinäppäinten tarkkaa suuntakarttaa ei päätellä tästä sopimuksesta.",
          "acceptance_observation": "Jos Working Topology -valinta toteutetaan, sen vaihtaminen voi muuttaa navigointireittiä muuttamatta Primary Layoutia, Rendered Layersia tai kanonisia Linkkejä.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-006"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-006 mixed planned; TO-005/007, NV-009/010/011/013.",
            "prior_source_wording_preserved_in_DOC": true,
            "release_interpretation_2026_11_20": {
              "status": "CONDITIONAL_CONTROL_NOT_MANDATORY",
              "evidence": "TO-006 is expressly conditional (if Working Topology selection is implemented), and its historical control has not been adopted as an unconditional release requirement.",
              "rule": "Retain separation between Primary Layout, the selected explicit Working Traversal context and Rendered Link Layers. Do not require or invent a separate Working Topology UI selector for the current release solely from TO-006 scope=in_scope. If a selector is later explicitly chosen, it may change the traversal context but neither canonical Link semantics nor current projection root ownership.",
              "requirement_identity_unchanged": true,
              "implementation_evidence_pending": true
            }
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-007",
          "name": "Rendered Topology Layers: rinnakkaiset johdetut Link-kerrokset",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee näkyviin 0..N erillistä relaatiotopologia- tai LinkType-kerrosta",
          "behavior_or_output": "Näytä kyseisessä projektiossa samasta CW-lähteestä johdetut valitut Link-kerrokset rinnakkain niin, että kanoniset Link Propertyt pysyvät samoina ja useat näkyvät reitit saavat tarpeelliset esityskiinnitykset.",
          "critical_constraints": "Näkyvä layer ei ole uusi kanoninen Link eikä samaan hierarkiaketjuun synny rinnakkaisprojektiota. Rendered Layers on erillinen Primary Layout- ja mahdollisesta Working Topology -asetuksesta. Kerrosten piilotus ei poista kanonisia Linkkejä.",
          "acceptance_observation": "Näytä kaksi erillistä LinkType-layeria ja piilota toinen: toinen säilyy, kanonisten Link Propertyjen määrä pysyy ennallaan ja projektioiden lukumäärä ei kasva.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-007"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-007/008/009, LK-021, PR-005, SC-011.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-008",
          "name": "LinkType-kohtainen näkyvyys ilman semanttista poistoa",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Visibility/Link types -valikossa yhden eksplisiittisen LinkType-layerin on/off",
          "behavior_or_output": "Muuta vain kyseisen LinkType-layerin esitysnäkyvyyttä projektiossa ja säilytä muiden kerrosten omat näkyvyysvalinnat.",
          "critical_constraints": "LinkType-sanasto on avoin, eikä näkyvyysasetus poista Link Propertyä, luo uutta LinkTypeä tai päättele semantiikkaa viivan muodosta. All Links -yleiskytkin ei korvaa LinkType-kohtaisia asetuksia.",
          "acceptance_observation": "Piilota LinkType A: B pysyy näkyvissä. Palauta A: samat kanoniset Linkit piirtyvät uudelleen ilman CW-kirjoitusta.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-008"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-002/007/008/009, PR-019, CCF link_model.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-009",
          "name": "All Links -näkyvyyskytkin säilyttää per-type-asetukset",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä käyttää koko Link-näkyvyyden väliaikaista ON/OFF-ohjausta",
          "behavior_or_output": "Ohita renderöinnissä tilapäisesti Linkien yhteinen näkyvyys ilman, että yksittäisten LinkType-layerien tallennetut näkyvyysvalinnat muuttuvat.",
          "critical_constraints": "Yleiskytkin on esitystilan override, ei Linkien kanoninen Delete tai per-type-asetusten reset. Palautettaessa aiemmat yksittäiset layer-valinnat tulevat taas voimaan.",
          "acceptance_observation": "A näkyvä, B piilossa → All Links OFF → All Links ON: A näkyy ja B pysyy piilotettuna, CW:n Link Propertyt muuttumattomina.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-009"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-007/008/009, FI-009, PR-019.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-010",
          "name": "Events-overlay näyttää eksplisiittisen Event-kausaliteetin",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä ottaa projektion Events-overlayn käyttöön",
          "behavior_or_output": "Näytä aktiivisesta CW:stä eksplisiittiset Event-Propertyt ja niihin liittyvät kanoniset Event-/Effect-/Handler-/Condition-Linkit soveltuvin näkyvyysasetuksin; esitä kausaalinen rakenne ilman uutta suoritustilaa.",
          "critical_constraints": "Event, Function ja Effect ovat Propertyjä; Event-overlay ei muuta Functionia Eventiksi eikä tee Event Propertystä uutta FILE-Entityä. Kausaali-Linkin lähde, owner ja endpointit tulevat CW:stä eivätkä rendererin viivoista. Overlay ei suorita Event- tai Function-logiikkaa.",
          "acceptance_observation": "Käytössä oleva Event ja sen Effect-kytkentä voidaan näyttää sekä piilottaa muuttamatta Entityjen ja Link Propertyjen määrää. Event-overlay ei käynnistä suoritusta.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-010"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-010, PP-010/011/012, CCF event_model/effect_model, BD-011.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-011",
          "name": "Functions-/Properties-detail layer",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Detail",
          "behavior_or_output": "Näytä sopivan tason Property-sisältö",
          "critical_constraints": "Propertyä ei irroteta omistajastaan",
          "acceptance_observation": "Zoom tai visiblity näyttää oikean Propertyn",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-012",
          "name": "Vertical Sort",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Vertical sort",
          "behavior_or_output": "Järjestä valitun semanttisen topologian mukaan",
          "critical_constraints": "Itsenäinen renderöityihin linkkityyppeihin nähden",
          "acceptance_observation": "Järjestys muuttuu, näkyvät Link-tyypit eivät",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-013",
          "name": "Hierarchy layout grammar 2D: ei StructureTree-topologia",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee 2D-hierarkkisen esitysgrammatiikan sille soveltuvassa projektiossa",
          "behavior_or_output": "Sovella olemassa oleviin eksplisiittisiin hierarkia- tai jäsenyysrelaatioihin 2D-hierarkialayoutin geometriakieli. Esityksen valinta ei muuta projisoitua kanonista CW-rakennetta.",
          "critical_constraints": "2D Hierarchy grammar ei ole StructureTree-topologian 2D-tila eikä muuta StructureTree 3D-only-sääntöä. Grammar on renderöinti-/layout-valinta, ei uusi LinkType, NodeType tai syntetisoitu hierarkia.",
          "acceptance_observation": "2D Hierarchy-asettelu näyttää soveltuvat suhteet ilman CW-diffiä. StructureTree-projektiossa 2D-dimensio pysyy kiellettynä.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-013"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-001/013, PR-007/008, FL-001, BD-005.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-014",
          "name": "Layout Grammar: Flowchart",
          "scope": "deferred",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Sovella flowchartin geometria/porttiprofiilia",
          "critical_constraints": "Käyttää yhteistä editointimekanismia",
          "acceptance_observation": "Sama CW ei muutu kielen vaihdosta",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "release_scope_resolution": {
            "decision": "DEFER_FLOWCHART_TO_NEXT_VERSION",
            "source": "user_direction_2026-11-19",
            "scope_before": "in_scope",
            "scope_after": "deferred",
            "target_version": "next_version_not_yet_numbered",
            "reason": "Flowchart is its own Ruleset; exact applicable Ruleset version, compatibility contract and canonical package binding are not resolved for Structure v0.1.0. The entire Flowchart feature, including visual node profiles and Flowchart-specific interactions, is excluded from current implementation and #LOGIC.",
            "historic_scope_preserved": false
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-015",
          "name": "Layout Grammar: Matrix",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä matriisipohjainen geometria",
          "critical_constraints": "Ei 2D StructureTree -autopolku",
          "acceptance_observation": "Matriisi on johdettu asettelu",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-016",
          "name": "Layout Grammar: Relational Schema",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä Entity/Property-rowt skeemana",
          "critical_constraints": "Ei uusi semanttinen Propertytyyppi",
          "acceptance_observation": "Property ja Link identity säilyvät",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-017",
          "name": "Layout Grammar: Timeline",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Projection/Layout",
          "behavior_or_output": "Näytä aikajanageometria ja monen ankkurin elementit",
          "critical_constraints": "Ei päättelyä ajallisista suhteista pelkän x-koordinaatin perusteella",
          "acceptance_observation": "Linkit noudattavat eksplisiittistä mallia",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-018",
          "name": "General-esitys ilman Mindmap-semanttista topologiaa",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Käyttäjä valitsee uuden General-esitysprofiilin",
          "behavior_or_output": "Näytä General-profiili yleisenä esitys- ja annotaatiokontekstina, jossa eksplisiittiset Entity-/Property-/Link-suhteet säilyvät kanonisina.",
          "critical_constraints": "Mindmap on vanha nimitys eikä uusi kanoninen NodeType, LinkType tai rinnakkainen layout engine. Pelkkä uuden profiilin valinta ei saa muuntaa tai päätellä CW-semanttiikkaa sanoista tai geometriasta.",
          "acceptance_observation": "General on käytettävissä uutena näkyvänä esitysvalintana; uuden Mindmap-topologian luomista ei tarjota, eikä profiilin vaihtaminen muuta CW:n sisältöä.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-018"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-018/019, FL-014/019, BD-005.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-019",
          "name": "Historian mindmap-esitys-ID käsitellään ei-semanttisena tilana",
          "scope": "ingress_compatibility_only",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Avataan vanha projektioesitystila, jossa on mindmap-niminen esitys-ID",
          "behavior_or_output": "Tunnista vanha tunniste esitystilan yhteensopivuustapauksena ja säilytä alkuperäinen CW-semanttinen sisältö; näytä soveltuva lukukelpoinen esitys tai diagnostiikka vanhasta tunnisteesta.",
          "critical_constraints": "Älä kirjoita hiljaisesti General-kanonista tyyppiä tai muuta Entity-/Link-tietoja historiatunnisteen perusteella. Legacy-ID ei oikeuta uuden Mindmap-topologian luomiseen eikä ohita käyttäjän nykyistä ProjectionSpace-omistajuutta.",
          "acceptance_observation": "Vanhan mindmap-esitystilan avaus ei muuta CW:hen tallennettuja kanonisia tunnisteita tai Linkkejä; vanhan tilan tulkinta on esityksellisesti tunnistettavissa.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "ingress_compatibility_only",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-018/019/021, FI-009, PR-019.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_020",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-020",
          "name": "Semantic Zoom",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "Zoomaa/projection detail",
          "behavior_or_output": "Näytä enemmän tai vähemmän eksplisiittisiä kohdepintoja",
          "critical_constraints": "Ei muuta canonical contentia",
          "acceptance_observation": "Tarkat Property/Link-kohteet avautuvat valittaessa",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-020"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_TO_021",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "TO-021",
          "name": "Tuntemattoman visual profile -arvon säilyttävä fallback",
          "scope": "in_scope",
          "specification_status": "mixed_locked_and_explicit_view_catalog",
          "trigger_or_input": "CW:n eksplisiittinen esitysprofiilin tunniste ei ole renderöijälle tuttu",
          "behavior_or_output": "Näytä geneerinen lukukelpoinen esitys tai eksplisiittinen unsupported-profile-diagnostiikka säilyttäen alkuperäinen tunniste ja kanoniset Entity-/Property-/Link-arvot.",
          "critical_constraints": "Ei hiljaista uudelleentypitystä, uuden NodeType-/LinkType-semanttiikan keksimistä tai renderöijän arvausta labelista. Tuntematon profiili ei ole peruste muokata alkuperäistä CW-dataa.",
          "acceptance_observation": "Tunnistamattomalla profiililla oleva Entity näkyy geneerisesti tai diagnostiikkana, mutta sen kanoninen tyyppi ja viitteet säilyvät muuttumattomina.",
          "functional_owner": "ProjectionEngine + TopologyAdapters + ProjectionState",
          "ui_location": "Projection / View / Visibility / Layout",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/orthogonality"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/topology_model"
            },
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/2"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/group_layout_settings"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:TO",
            "clause_id": "TO-021"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_TOPOLOGY_PRESENTATION_RECONCILIATION",
            "review_basis": "TO-021, BD-005/009, FL-002, PR-019.",
            "prior_source_wording_preserved_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_TO_008_TO_TO_009",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:TO",
          "property_ref": "REQ_TO_008"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:TO",
          "property_ref": "REQ_TO_009"
        },
        "properties": {}
      }
    }
  ]
}
