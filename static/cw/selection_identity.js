// Canonical target validation for all Structure authoring surfaces.
// This is a pure view-state normalizer, NOT an Entity/Property/Link store.
// The mounted CW navigation is the only source of resolvable identities.
const address=(value,label)=>{
  if(!value||typeof value!=='object'||Array.isArray(value)
    ||typeof value.entity_ref!=='string'||!value.entity_ref
    ||typeof value.property_ref!=='string'||!value.property_ref)
    throw Error(label+' requires exact {entity_ref, property_ref}');
  return {entity_ref:value.entity_ref,property_ref:value.property_ref};
};

export function normalizeCanonicalSelection(navigation,selection={}){
  if(!(navigation?.byRef instanceof Map))
    throw Error('Canonical CW navigation is required for selection');
  if(!selection||typeof selection!=='object'||Array.isArray(selection)
    ||!Array.isArray(selection.entity_refs??[]))
    throw Error('Canonical selection requires an Entity reference array');
  const refs=selection.entity_refs??[];
  if(refs.some(ref=>typeof ref!=='string'||!navigation.byRef.has(ref)))
    throw Error('Canonical selection Entity does not resolve');
  const entities=[...new Set(refs)].sort();
  const property=selection.property==null?null:address(selection.property,'Property');
  const link=selection.link==null?null:address(selection.link,'Link');
  if((property&&link)||((property||link)&&entities.length))
    throw Error('Selection cannot mix Entity, Property and Link targets');
  for(const [kind,target] of [['Property',property],['Link',link]]){
    if(!target)continue;
    const owner=navigation.byRef.get(target.entity_ref);
    const matches=(owner?.properties??[]).filter(p=>p?.id===target.property_ref);
    if(matches.length!==1)throw Error(kind+' target does not resolve uniquely');
    if((kind==='Link')!==(matches[0].property_type_ref==='link'))
      throw Error(kind+' target has incorrect canonical Property type');
  }
  return {entity_refs:entities,property,link};
}
// Reconcile a transient selection against a newly accepted same-source
// document. Deleted/hidden endpoints must not resurrect across revisions.
export function reconcileCanonicalSelection(navigation,previous){
  if(!previous)return {entity_refs:[],property:null,link:null};
  try{return normalizeCanonicalSelection(navigation,previous);}
  catch{return {entity_refs:[],property:null,link:null};}
}
export function canonicalSelectionKey(sourceId,selection){
  if(typeof sourceId!=='string'||!sourceId)
    throw Error('Canonical selection requires source identity');
  return JSON.stringify([
    sourceId,[...selection.entity_refs].sort(),
    selection.property?.entity_ref??null,selection.property?.property_ref??null,
    selection.link?.entity_ref??null,selection.link?.property_ref??null,
  ]);
}
