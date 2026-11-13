// Compatibility forwarding only. Canonical Link construction is implemented
// exclusively by link_draft.js; this file is not a second authoring path.
import {prepareCanonicalLink} from './link_draft.js';
export function prepareDependencyLink({
  provider_entity_ref,dependent_entity_ref,rule,
  existing_properties=[],property_id=null,extra_value_fields={},
}={}){
  return prepareCanonicalLink({
    rule,parent:{type:'main',entity_ref:provider_entity_ref},
    child:{type:'main',entity_ref:dependent_entity_ref},
    owner_entity_ref:dependent_entity_ref,
    existing_properties,property_id,extra_value_fields,
  });
}
export function dependencyLinkPropertyId(providerEntityRef){
  if(typeof providerEntityRef!=='string'||!providerEntityRef)
    throw Error('Provider Entity ref required');
  const token=providerEntityRef.replace(/^#/,'').split(':').pop()
    .toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  return 'LINK_'+token+'_DEPENDENCY';
}
