{
  "id": "#CTRCT:Structure:AN",
  "name": "Anchorit, socketit ja reititys — Requirements contract",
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
          "#ABS:Structure:AN"
        ],
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_001",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-001",
          "name": "Universal Anchor",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Kohde-elementillä on linkitettävä osa",
          "behavior_or_output": "Näytä yksi yleinen anchor-mekanismi",
          "critical_constraints": "Ei jokaiselle diagrammille omaa linkkisemantiikkaa",
          "acceptance_observation": "Sama anchor contract eri elementoissa",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-001"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_002",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-002",
          "name": "Anchor owner",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Anchorin käyttö",
          "behavior_or_output": "Resolvoi omistava elementti",
          "critical_constraints": "Ei geometriasta päätelty owner",
          "acceptance_observation": "Oikea Entity/Property target",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-002"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_003",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-003",
          "name": "Anchor elementin reunalla",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Node link target",
          "behavior_or_output": "Aseta anchor reunageometriaan",
          "critical_constraints": "Reuna on sijainti ei semantiikka",
          "acceptance_observation": "Viiva liittyy haluttuun kohtaan",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-003"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_004",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-004",
          "name": "Anchor elementin sisällä",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Schema/Timeline target",
          "behavior_or_output": "Aseta anchor sisäiseen row/alueeseen",
          "critical_constraints": "Sisäsijainti ei uusi semanttinen identity",
          "acceptance_observation": "Oikea kohde linkitettävissä",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-004"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_005",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-005",
          "name": "Monet anchor-roolit",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Elementti tarjoaa useita kohteita",
          "behavior_or_output": "Näytä roolit saman mekanismin kautta",
          "critical_constraints": "Role explicit element capability",
          "acceptance_observation": "Ei omaa Schema-link-editoria",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-005"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_006",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-006",
          "name": "Anchor capability",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Kysely saatavilla olevista targeteista",
          "behavior_or_output": "Näytä vain eksplisiittisesti soveltuvat",
          "critical_constraints": "Ei pelkän muodon perusteella hyväksyntää",
          "acceptance_observation": "Virheellinen kohde ei tule validina ehdokkaana",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-006"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_007",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-007",
          "name": "Closest anchor pair",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Node siirtyy",
          "behavior_or_output": "Päivitä visuaalinen anchor-valinta geometry-adaptiivisesti",
          "critical_constraints": "Ei muuta Link endpointia",
          "acceptance_observation": "Viiva pysyy luettavana siirtelyn jälkeen",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-007"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_008",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-008",
          "name": "Anchor endpoint handle",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Valittu Link",
          "behavior_or_output": "Endpoint handle pysyy käytössä",
          "critical_constraints": "Auto Align ei saa peittää sitä",
          "acceptance_observation": "Rewire onnistuu Align ON -tilassa",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-008"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_009",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-009",
          "name": "Primary parent anchor",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Hierarkialinkin lähtö",
          "behavior_or_output": "Reititys alkaa parent anchorilta",
          "critical_constraints": "Ei mielivaltaista node-center viivaa",
          "acceptance_observation": "Kaikki parent Linkit samaa mallia",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-009"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_010",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-010",
          "name": "Layout handle junction",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Primary Link",
          "behavior_or_output": "Reititä layout junctionin kautta",
          "critical_constraints": "Yksi malli myös DAG:ssa",
          "acceptance_observation": "Jokainen näkyvä primary Link käy junctionin kautta",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-010"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_011",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-011",
          "name": "Primary child anchor",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Hierarkialinkin pääte",
          "behavior_or_output": "Reititys päättyy child anchoriin",
          "critical_constraints": "Ei pudoteta many-to-one linkkejä",
          "acceptance_observation": "Jokainen child target näkyy",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-011"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_012",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-012",
          "name": "Flowchart 90° routing",
          "scope": "deferred",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Flow Link on flowchart-profiili",
          "behavior_or_output": "Ortogonaalinen reitti",
          "critical_constraints": "Ei kulkusuunnan arvausta ruudusta",
          "acceptance_observation": "Reitti ei backtrackkaa lähellä olevilla porttipareilla",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-012"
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
      "id": "REQ_AN_013",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-013",
          "name": "Flowchart target arrow",
          "scope": "deferred",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Flow Link renderöinti",
          "behavior_or_output": "Nuolimerkki kohdepäässä",
          "critical_constraints": "Suunta CW:stä",
          "acceptance_observation": "Oikea target näkyy",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-013"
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
      "id": "REQ_AN_014",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-014",
          "name": "General curved routing",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Ei-flow yleinen linkki",
          "behavior_or_output": "Säilytä sopiva kaareva reitti",
          "critical_constraints": "Flowchart-tyyli ei muuta muita linkkityylejä",
          "acceptance_observation": "Päällekkäiset profiilit voivat olla samassa editorissa",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-014"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_015",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-015",
          "name": "Ankkurin esityskiinnitys",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Siirrä anchorin visuaalinen paikka",
          "behavior_or_output": "Päivitä vain projection attachment",
          "critical_constraints": "Ei automaattista semantic rewirea",
          "acceptance_observation": "Property owner ja Link direction muuttumattomat",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-015"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "REQ_AN_016",
      "property_type_ref": "data",
      "ruleset_ref": "RULESET_DATA",
      "status": "unlocked",
      "value": {
        "data_type_ref": "structure_requirement",
        "value": {
          "id": "AN-016",
          "name": "2D/3D geometriavalinta",
          "scope": "in_scope",
          "specification_status": "locked_anchor_principles",
          "trigger_or_input": "Endpointtien dimensionaalisuus",
          "behavior_or_output": "Valitse 2D jos molemmat 2D, muussa tapauksessa 3D",
          "critical_constraints": "Ei muuta LinkTypeä",
          "acceptance_observation": "Neljä yhdistelmää käy samalla identiteettimallilla",
          "functional_owner": "UniversalAnchor + EndpointResolver + GeometryAdapter",
          "ui_location": "Canvas node handles + Inspector",
          "ui_location_status": "proposed_from_prior_W08",
          "source_references": [
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/universal_anchor"
            },
            {
              "source": "Structure_Flow_State_2D_handover_2026-10-30(2).json",
              "json_pointer": "/universal_2d_3d_element_model/link_renderer_dispatch"
            },
            {
              "source": "Structure_2D_CW_FloatType_handover_2026-10-12(1).json",
              "json_pointer": "/float_type_anchor_behavior"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/primary_link_routing"
            },
            {
              "source": "Structure_handover_2026-10-14_primary-routing(1).json",
              "json_pointer": "/decision_ports"
            }
          ],
          "implementation_status": "not_reverified_for_dc_temp",
          "comment": "Dokumentoitu vaatimuskartoitus, ei väite nykyisen branchin selainkäytöksen toimivuudesta.",
          "dc_temp_audit_disposition": "candidate_in_scope_needs_acceptance_evidence",
          "doc_evidence": {
            "doc_entity_ref": "#DOC:Structure:AN",
            "clause_id": "AN-016"
          },
          "contract_review_state": "CTRCT_DERIVATION_DRAFT"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_003_TO_AN_002",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_003"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_002"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_003",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_003"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_004",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_004"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_005",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_005"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_006",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_006"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_007",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_007"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_BD_005_TO_AN_015",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:BD",
          "property_ref": "REQ_BD_005"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_015"
        },
        "properties": {}
      }
    },
    {
      "id": "LINK_DEP_AN_001_TO_AN_016",
      "property_type_ref": "link",
      "ruleset_ref": "RULESET_LINK_DEPENDENCY",
      "status": "unlocked",
      "value": {
        "link_type_ref": "dependency",
        "parent_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_001"
        },
        "child_ref": {
          "entity_ref": "#CTRCT:Structure:AN",
          "property_ref": "REQ_AN_016"
        },
        "properties": {}
      }
    }
  ]
}
