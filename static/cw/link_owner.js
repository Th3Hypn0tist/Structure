// Resolves canonical Link Property ownership from the mounted CW Ruleset.
// This is an authoring adapter, not a new semantic registry or a validator.
// Visual source, target, gesture initiator and selected canvas do not imply owner.
export function resolveCanonicalLinkOwner(rule,parent,child) {
  if(!rule||typeof rule!=='object')throw Error('CW Link requires a Ruleset');
  for(const [slot,endpoint] of [['parent_ref',parent],['child_ref',child]]){
    if(!endpoint||typeof endpoint.entity_ref!=='string'||!endpoint.entity_ref
      ||!['main','prop'].includes(endpoint.type))
      throw Error(slot+' requires a resolved canonical Entity or Property endpoint');
  }
  if(rule.property_owner!==undefined && rule.property_owner!==null){
    if(typeof rule.property_owner!=='string'||!rule.property_owner
      ||!rule.semantic_roles||typeof rule.semantic_roles!=='object')
      throw Error('CW Ruleset Property ownership metadata is malformed');
    const roles=['parent_ref','child_ref'].filter(slot=>
      rule.semantic_roles[slot]===rule.property_owner);
    if(roles.length!==1)
      throw Error('CW Ruleset Property owner must resolve to exactly one endpoint role');
    return roles[0]==='parent_ref'?parent.entity_ref:child.entity_ref;
  }
  // Legacy mounted package DRs have no owner-role metadata. Only the
  // pre-existing, explicitly supported authoring signatures survive here.
  if(parent.entity_ref===child.entity_ref)return parent.entity_ref;
  if(rule.link_type_ref==='event_condition')return child.entity_ref;
  if(rule.link_type_ref==='event_cause')return parent.entity_ref;
  throw Error('Cross-Entity Link requires package-derived property_owner and semantic_roles');
}

export function encodeCanonicalLinkEndpoint(endpoint,ownerEntityRef){
  if(!endpoint||!['main','prop'].includes(endpoint.type)
    ||typeof endpoint.entity_ref!=='string'||!endpoint.entity_ref)
    throw Error('CW Link endpoint must have explicit resolved identity');
  if(typeof ownerEntityRef!=='string'||!ownerEntityRef)
    throw Error('CW Link Property owner must be an Entity ref');
  if(endpoint.type==='main')return endpoint.entity_ref;
  if(typeof endpoint.property_ref!=='string'||!endpoint.property_ref)
    throw Error('CW Link Property endpoint requires owner-local Property ref');
  return endpoint.entity_ref===ownerEntityRef
    ?endpoint.property_ref
    :{entity_ref:endpoint.entity_ref,property_ref:endpoint.property_ref};
}
