{
  "id": "#CTRCT:Structure:SC",
  "name": "Yhteinen 2D/3D scene ja geometria — Requirements contract",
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
          "#ABS:Structure:SC"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-001",
          "name": "Yksi yhteinen maailma",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q37_backface_mirrored",
          "trigger_or_input": "Avaa workspace",
          "behavior_or_output": "Yksi yhteinen maailma: world-fixed 2D-plane, 3D-geometriat samassa scenessä; 3D-piirtojärjestys on 2D:tä edellä riippumatta kamerasta.",
          "critical_constraints": "Ei kahta rinnakkaista sceneä eikä camera-facing 2D-overlayta. 2D-tason world-transformaatio on kiinteä. 3D-nodet ovat aina 2D-nodejen edellä piirtojärjestyksessä, myös silloin kun kamera on tason toisella puolella. 2D-nodet näkyvät kaksipuolisina: myös tason takapuolelta katsottaessa. Takapuolella käytetään samaa kaksipuolista pintamateriaalia: teksti ja sisältö peilautuvat; ei erillistä taustapintamateriaalia.",
          "acceptance_observation": "Kameraa pyöritettäessä 2D-taso ei liiku; 3D esitykset piirtyvät 2D-esitysten edelle molemmilta suunnilta. 2D-nodet näkyvät myös world-fixed-tason takapuolelta katsottaessa. Takapuolelta sama 2D-sisältö näkyy peilikuvana.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_mirrored_content",
              "original_source_label": "Käyttäjän vastaus kysymykseen 37 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-002",
          "name": "2D planar placement",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q37_backface_mirrored",
          "trigger_or_input": "Lisää 2D-projektio",
          "behavior_or_output": "Piirrä kaikki 2D-projektioiden nodet samalle maailmassa kiinteälle tasolle. Taso voidaan katsella eri kamerakulmista; 3D-nodet renderöidään sen esitysten edelle.",
          "critical_constraints": "Kaikilla 2D-nodeilla yhteinen world-fixed-taso. Renderöintiprioriteetti ei muuta tämän tason geometriapositioita, eikä 2D-taso seuraa kameraa. 2D-nodet näkyvät kaksipuolisina: myös tason takapuolelta katsottaessa. Takapuolella käytetään samaa kaksipuolista pintamateriaalia: teksti ja sisältö peilautuvat; ei erillistä taustapintamateriaalia.",
          "acceptance_observation": "2D-tason sijainti/orientaatio eivät muutu kameraa pyöritettäessä; 3D piirtyy aina 2D:n eteen. 2D-nodet näkyvät myös world-fixed-tason takapuolelta katsottaessa. Takapuolelta sama 2D-sisältö näkyy peilikuvana.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_mirrored_content",
              "original_source_label": "Käyttäjän vastaus kysymykseen 37 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-003",
          "name": "3D volumetric placement",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q35_2d_double_sided_scene_policy",
          "trigger_or_input": "Lisää 3D-projektio",
          "behavior_or_output": "Piirrä 3D-geometriat samaan world-space sceneen. 3D:n esitykset renderöidään 2D-nodien päälle kameran puoleen katsomatta.",
          "critical_constraints": "2D-taso pysyy world-fixed. Piirtojärjestyksen prioriteetti ei pakota siirtämään 3D-objekteja koordinaatistossa tai palauttamaan 2D–3D collision-testiä. 3D–3D collision ja 3D-syvyystestaus perustuvat todelliseen geometriaan. 2D-nodejen kaksipuolisuus ei muuta 3D:n renderöintietusijaa.",
          "acceptance_observation": "Kamera kummallakin puolella 2D-tasoa: 3D piirtyy 2D:n eteen; 3D-esitysten keskinäinen järjestys perustuu edelleen 3D-syvyyteen.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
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
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-004",
          "name": "2D/3D samanaikainen renderöinti",
          "scope": "in_scope",
          "specification_status": "user_confirmed_2026_11_15_q38_backface_editing_allowed",
          "trigger_or_input": "Useampi instanssi näkyvissä",
          "behavior_or_output": "Renderöi 2D ja 3D samassa scenessä niin, että 3D-esitykset ovat aina 2D:n edessä kameran sijainnista riippumatta.",
          "critical_constraints": "2D ei katoa 3D:n aktivoituessa. 2D-taso ei kierry kameran mukana, eikä prioriteetti ole toinen erillinen canvas tai semanttinen autoriteetti. 2D-nodet näkyvät kaksipuolisina myös tason takapuolelta. Kun 3D-node peittää 2D-noden ruudulla, klikataan päällimmäistä 3D-nodea; 2D-nodeen ei kierrätetä toistoklikkauksilla. Takapuolella käytetään samaa kaksipuolista pintamateriaalia: teksti ja sisältö peilautuvat; ei erillistä taustapintamateriaalia. Kaksipuolisen 2D-noden valinta ja editointi ovat käytettävissä myös takapuolelta; ei erillistä takapuolen read-only-rajausta.",
          "acceptance_observation": "Yhteinen scene ja molemmat esitystyypit säilyvät; 3D piirretään 2D:n päälle myös kameran kiertyessä 2D-tason taakse. 2D-nodet näkyvät myös world-fixed-tason takapuolelta katsottaessa. Ruudulla päällekkäisten 3D- ja 2D-nodejen valinta kohdistuu 3D-nodeen; kamerakulmaa muuttamalla näkyviin saatu 2D-node on valittavissa. Takapuolelta sama 2D-sisältö näkyy peilikuvana. Peilautuvan 2D-noden saa valittua ja muokattua myös takapuolelta, mikäli CW on kirjoitettavissa ja 3D-node ei peitä valintaa.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_mirrored_content",
              "original_source_label": "Käyttäjän vastaus kysymykseen 37 2026-11-15"
            },
            {
              "source": "Structure_dc-temp_Functional_Catalog_v1.0.54.json",
              "json_pointer": "/user_clarification_2026_11_15_2d_backface_interaction",
              "original_source_label": "Käyttäjän vastaus kysymykseen 38 2026-11-15"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-03",
            "status": "aligned_with_current_decision",
            "source": "2026-11-15 Q38",
            "remark": "Shared world-fixed scene, 3D render/pick priority, no separate 2D/3D semantic authority."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-005",
          "name": "Projection-local → world: kanoninen Transform ja esitys-Transform erikseen",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Kanonista Nodea tai ProjectionSpacen projektioesitystä siirretään, kierretään, skaalataan tai poimitaan",
          "behavior_or_output": "Johda scenen world-geometria kanonisista Entity Transformeista sekä käyttäjän ProjectionSpaceen kuuluvista erillisistä projektioesityksen transformaatioista. Käytä samaa world-sijoittelua näkyvien Link-kiinnitysten ja hit-testien laskentaan.",
          "critical_constraints": "Kanoninen Entityn parent-relative Transform on CW:n omistama; esityskohtainen projection-offset/rotation/scale kuuluu ProjectionSpaceen. Esitystilan world-muunnos ei muuta Linkin kanonista owneria, endpointteja tai directionia. Muunnoksen täsmällinen matriisijärjestys ei ole tämän yleisen toimintovaatimuksen päätös.",
          "acceptance_observation": "Projektioesityksen esitys-Transformin muutos siirtää renderöinnin, Link-ankkurit ja hit-testit johdonmukaisesti mutta ei tuota CW-diffiä. Kanoninen Node Drag kirjoittaa hyväksytyssä Dropissa CW:n Node Transformin.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-005"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_SCENE_SELECTION_DECISIONS",
            "review_basis": "SC-005, FI-009, PR-013–016, EN-013, LK-030.",
            "original_source_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-006",
          "name": "2D–2D Link-render-dispatch",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Linkin päätepisteet molemmat 2D",
          "behavior_or_output": "Käytä 2D:n reititys- ja vuorovaikutustapaa",
          "critical_constraints": "Vaihtaa vain geometriaa",
          "acceptance_observation": "Link näkyy oikeilla 2D-ankkureilla",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-007",
          "name": "2D–3D Link-render-dispatch",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Link yhdistää 2D- ja 3D-kohteet",
          "behavior_or_output": "Käytä 3D-geometrian reititystä",
          "critical_constraints": "Sama kanoninen Link",
          "acceptance_observation": "Link näkyy saman scenen yli",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-008",
          "name": "3D–2D Link-render-dispatch",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Link yhdistää 3D- ja 2D-kohteet",
          "behavior_or_output": "Käytä 3D-geometrian reititystä",
          "critical_constraints": "Sama kanoninen Link",
          "acceptance_observation": "Linkin suunta CW:stä, ei pinnan järjestyksestä",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-009",
          "name": "3D–3D Link-render-dispatch",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Molemmat päät 3D:ssä",
          "behavior_or_output": "Käytä 3D:n reititystä",
          "critical_constraints": "Kanoninen owner ei riipu grafiikasta",
          "acceptance_observation": "Link seuraa kohteiden liikettä",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-010",
          "name": "Projektioiden väliset Linkit yhteisessä scenessä",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Saman CW:n Linkin päätepisteiden näkyvät esitykset sijaitsevat eri parentittomissa hierarkiaketjuprojektioissa",
          "behavior_or_output": "Muodosta yhteiseen sceneen kanonisen Link Propertyn johdettu viivageometria oikeiden Entity-/Property-endpointtien ja niiden näkyvien esityskiinnitysten perusteella. Päivitä viiva, kun kumman tahansa projektioesityksen geometry muuttuu.",
          "critical_constraints": "Link on yksi kanoninen owner-scoped Property, vaikka sillä voi olla useita näkymäkiinnityksiä. Rendering ei synnytä uutta Entityä, Linkkiä, parent-suhdetta eikä rinnakkaista projektiota samalle ketjulle. Endpointin muutos vaatii eksplisiittisen Link-editin.",
          "acceptance_observation": "Liikuta eri hierarkiaketjuissa näkyviä Linkin päätepisteitä: viiva seuraa niitä. CW:n Link Propertyn identity ja endpointit säilyvät; samaa ketjua ei monisteta.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-010"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_SCENE_SELECTION_DECISIONS",
            "review_basis": "SC-010, LK-011/021/022/030, PR-001/005, LY-018.",
            "original_source_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-011",
          "name": "Sama kanoninen Entity useina topologia-occurrenceina",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Yhdessä projektiossa esitetään samaa Entityä useassa valitussa topologia- tai reittiesityksessä",
          "behavior_or_output": "Näytä tarvittavat johdetut occurrence-esitykset samasta kanonisesta Entity-identiteetistä. Niiden valinta normalisoituu samaan kanoniseen Entityyn; ==-toiminto voi yhdistää täsmälleen saman identiteetin occurrenceja johdetuksi read-only-esitykseksi.",
          "critical_constraints": "Occurrence ei ole uusi kanoninen Entity, FILE, Link eikä toinen saman parentittoman ketjun projektio. Eri Entityjä ei yhdistetä nimen tai visuaalisen läheisyyden perusteella. == ei ole Entity Merge eikä muokattava occurrence.",
          "acceptance_observation": "Sama Entity näkyy kahdessa saman projektion esityskerroksessa: sillä on yksi kanoninen ID. == yhdistää vain näiden täsmällisten identiteettien johdetut esitykset muuttamatta CW:tä tai projektiomäärää.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-011"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_SCENE_SELECTION_DECISIONS",
            "review_basis": "SC-011/012/015, EN-012, SE-011/012, Q50/Q53.",
            "original_source_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-012",
          "name": "Exact Identity Collapse ==",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Päällekkäisiksi yhdistettävät identtiset viitteet",
          "behavior_or_output": "Yhdistä täsmälleen samaa kanonista Entityä edustavat occurrence-esitykset yhdeksi johdetuksi ==-esitykseksi.",
          "critical_constraints": "Vain exact identity. Yhdistetty ==-esitys on READ-ONLY: ei suoraa Entity/Property/Link-editointia, raahausta, rewirea tai Deleteä ==-kohteeseen; lähde-esitysten tiedot säilyvät. Ei kanonista mergeä.",
          "acceptance_observation": "== tuottaa yhteisen luettavan esityksen, mutta ei CW-muutosta eikä rinnakkaista projektiota; yhdistetyn kohteen muokkauskäskyt eivät tee muutoksia.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-012"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-06",
            "status": "aligned_with_current_decision",
            "source": "Q53",
            "remark": "== exact identity occurrence collapse only, read-only and noncanonical."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-013",
          "name": "== Selected",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Käyttäjä valitsee == Selected",
          "behavior_or_output": "== Selected yhdistää valinnan exact-identity-vastineet esityksellisesti.",
          "critical_constraints": "Vain identtiset canonical-refit; ==-yhdistelmä on read-only. Ei rinnakkaisia projektioinstansseja.",
          "acceptance_observation": "Valittu exact-identity-joukko näkyy yhdistettynä, eikä yhdistelmästä voi käynnistää muokkausta.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-013"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-014",
          "name": "== All Visible",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Käyttäjä valitsee == All visible",
          "behavior_or_output": "== All Visible yhdistää kaikkien näkyvien samaa canonical-refiä edustavien occurrencejen esitykset.",
          "critical_constraints": "Sama nimi ei riitä yhdistämiseen; read-only yhdistelmä, ei CW-muutosta eikä projektioiden duplikaatteja.",
          "acceptance_observation": "Kaikki saman identiteetin vastaavat näkyvät esiintymät yhdistyvät; eri identiteetit eivät. Yhdistetty kohde ei ole muokattava.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-015",
          "name": "Monta occurrencea: centroid",
          "scope": "in_scope",
          "specification_status": "user_confirmed_q53_exact_identity_collapse_read_only",
          "trigger_or_input": "Useita esiintymiä collapse-tilassa",
          "behavior_or_output": "Usean saman identiteetin occurrence-esityksen ==-sijainti johdetaan aiemmin määritellystä yhteisestä keskipisteestä.",
          "critical_constraints": "Keskipiste on vain johdettua geometriaa; alkuperäisten occurrencejen sijainnit säilyvät. Yhdistetty esitys on read-only.",
          "acceptance_observation": "==-yhdistelmän sijainti on johdettu; purkamisen jälkeen alkuperäiset sijainnit säilyvät; CW muuttumaton.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "in_scope_locked_by_q53_needs_implementation",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-06",
            "status": "aligned_with_current_decision",
            "source": "Q53",
            "remark": "Derived centroid only; originals retained."
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-016",
          "name": "Scenen geometrian päivitys hyväksytystä CW-revisiosta ja ProjectionSpacesta",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "CW-commit julkaisee uuden revision tai käyttäjä muuttaa ProjectionSpace-esitystilaa",
          "behavior_or_output": "Päivitä yhteisen scenen johdettu geometria aktiivisen CW-identiteetin viimeisimmästä hyväksytystä revisiosta ja kyseisen käyttäjän PresentationSpace-omistajuuden mukaisesta ProjectionSpace-tilasta. Päivitä muuttuneiden kohteiden Link-kiinnitykset sekä näkymät tarvitsematta toista kanonista mallia.",
          "critical_constraints": "CW:n revision ja ProjectionSpacen esitysmuutoksen tilat ovat erilliset. Stale CW-vastetta tai vanhaa occurrencea ei saa kirjoittaa takaisin kanoniseksi Entityksi. 2D/3D ovat sama scene, eivät rinnakkaisia auktoriteetteja.",
          "acceptance_observation": "Hyväksy CW:n kanoninen Link-muutos: molempien geometriaesitysten viitteet päivittyvät samaan revisioon. Muuta vain ProjectionSpace-offsetia: scenen geometry muuttuu ilman CW-commitia.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-016"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "status": "DRAFT_RECONCILED_TO_EXISTING_SCENE_SELECTION_DECISIONS",
            "review_basis": "SC-016/019, FI-009, RS-006/007/014, PR-019, Q54.",
            "original_source_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_017",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-017",
          "name": "Eri geometrioiden ominaisuudet",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Saman abstraktin operaation 2D/3D gestuuri",
          "behavior_or_output": "Adapteri tuottaa vastaavan intentin",
          "critical_constraints": "2D/3D-spesifinen hit-test saa olla erilainen",
          "acceptance_observation": "EditorCommands saa samaan muotoon muunnetun intentin",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-017"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_018",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-018",
          "name": "2D authoring yhteisessä canvaksessa",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Piirrä tai editoi 2D-objektia",
          "behavior_or_output": "Ele tapahtuu näkyvässä yhteisessä työtilassa",
          "critical_constraints": "Ei piilotettuun toiseen editoriin sidottu toteutus",
          "acceptance_observation": "Node voidaan luoda näkyvän planar-projektion sisään",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-018"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_SC_019",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "SC-019",
          "name": "Yhden yhteisen scenen elinkaari ilman rinnakkaista UI- tai mallikerrosta",
          "scope": "in_scope",
          "specification_status": "locked_target_and_design_decomposition",
          "trigger_or_input": "Vaihda CW-lähde, aktiivinen projektio, esityksen topologia tai hyväksy CW-/ProjectionSpace-muutos",
          "behavior_or_output": "Ylläpidä yhtä sceneä, yhtä aktiivista kameraa, ja yhden CW-lähteen johdettuja parentittomien hierarkiaketjujen projektioita. Päivitä vain toiminnon kohteena oleva geometry ja siihen liittyvät esitysliitteet; lähteen vaihto muodostaa sen ketjujen yhden projektioesityksen oikeasta CW-snapshotista ja käyttäjän ProjectionSpacesta.",
          "critical_constraints": "Ei kahta rinnakkaista 2D/3D-sceneä, erillistä 2D/3D-semanttista editoria, duplikoitua toolbaria eikä saman ketjun toista projektiota. Projektioselect ei automaattisesti liikuta yhteistä kameraa. Sessionin projection-only Remove ei poista CW:tä eikä luo pysyvää piilomerkintää.",
          "acceptance_observation": "Vaihda 2D/3D-esitysten tai eri hierarkiaketjujen välillä: scene ja kamera pysyvät yhteisinä. Projektion valinta ei liikuta kameraa; Reload rekonstruoi parentittomat ketjut oikean lähteen CW:stä ilman kopioita.",
          "functional_owner": "SceneComposer + GeometryAdapters (2D/3D)",
          "ui_location": "Yksi spatiaalinen työskentelycanvas",
          "ui_location_status": "locked_spatial_requirement",
          "source_references": [
            {
              "source": "Structure_handover_2026-11-13_v1.0.0(2).json",
              "json_pointer": "/user_confirmed_decisions/0"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/terminology"
            },
            {
              "source": "Structure_Unified_Canvas_Worklist_Handover_v1.0.0(2).json",
              "json_pointer": "/work_packages/4"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_Consolidated_Master_Handover_v1.0.0.json",
              "json_pointer": "/current_state/projection_and_scene/scene"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:SC",
            "clause_id": "SC-019"
          },
          "contract_review_state": "CTRCT_RECONCILIATION_DRAFT",
          "contract_decision_reconciliation": {
            "case": "D-03",
            "status": "DRAFT_RECONCILED_TO_EXISTING_SCENE_SELECTION_DECISIONS",
            "source": "current unified-scene specification",
            "remark": "Projection change updates needed instances within one scene.",
            "review_basis": "SC-001/004/019, PR-001/002/017/022, NV-016, UI-001, Q50/Q52/Q54.",
            "original_source_retained_in_DOC": true
          }
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_RS_006_TO_SC_016",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:RS",
          "property_ref": "REQ_RS_006"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_016"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SC_001_TO_SC_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SC_011_TO_SC_012",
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
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_012"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SC_012_TO_SC_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_012"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_SC_001_TO_SC_018",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:SC",
          "property_ref": "REQ_SC_018"
        },
        "properties": {}
      }
    }
  ]
}
