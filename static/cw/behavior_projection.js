// Structure CW behavior projection, read-only. These are Property addresses
// within existing Entity nodes, not new Entities and not executable behavior.
// No assumed Function→Event edge: only a declared Link Property creates one.
const TYPES=new Set([
  'event_input','event_output','event_handler','event_cause','event_condition',
  'event_effect','event_dispatch','effect_target','function_call',
]);

export function projectBehavior(document,canonicalLinks,ownerEntityRef=null){
  if(!Array.isArray(document?.entities)||!Array.isArray(canonicalLinks)){
    throw new Error('Behavior projection requires CW Entities and resolved Link index');
  }
  const index=new Map(document.entities.map(e=>[e.id,e]));
  if(ownerEntityRef!==null&&!index.has(ownerEntityRef)){
    throw new Error('Behavior owner Entity must resolve');
  }
  const addresses=[],edges=[],gaps=[];
  const seen=new Set();
  const addAddress=(endpoint)=>{
    if(endpoint?.status!=='resolved')return;
    const key=JSON.stringify([endpoint.entity_ref,endpoint.property_ref??null]);
    if(seen.has(key))return;
    seen.add(key);
    const owner=index.get(endpoint.entity_ref);
    const prop=endpoint.property_ref==null?null
      :owner?.properties?.find(p=>p.id===endpoint.property_ref);
    addresses.push({
      entity_ref:endpoint.entity_ref,
      property_ref:endpoint.property_ref??null,
      kind:prop?.property_type_ref??(endpoint.type==='main'?'entity':'unknown'),
    });
  };
  for(const link of canonicalLinks){
    if(!TYPES.has(link.link_type_ref))continue;
    const incident=ownerEntityRef===null
      ||link.owner_entity_ref===ownerEntityRef
      ||link.from?.entity_ref===ownerEntityRef
      ||link.to?.entity_ref===ownerEntityRef;
    if(!incident)continue;
    if(link.status!=='resolved'){
      gaps.push({
        owner_entity_ref:link.owner_entity_ref,
        property_ref:link.property_ref,
        type:link.link_type_ref,
        reason:'unresolved_endpoint',
      });
      continue;
    }
    addAddress(link.from);addAddress(link.to);
    edges.push({
      owner_entity_ref:link.owner_entity_ref,property_ref:link.property_ref,
      type:link.link_type_ref,
      from:{entity_ref:link.from.entity_ref,
        property_ref:link.from.property_ref??null},
      to:{entity_ref:link.to.entity_ref,
        property_ref:link.to.property_ref??null},
    });
  }
  return {addresses,edges,gaps};
}
