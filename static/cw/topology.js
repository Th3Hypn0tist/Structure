// Working topology is a user-selected navigation projection, not the
// primary link layout selector and never an alternative semantic authority.
// Link membership comes solely from resolved, explicit canonical Link Properties.
export function linkTopologyView(links, focusRef, typeRef='*', requestedPage=0, pageSize=48){
  if(typeof focusRef!=='string'||!focusRef)throw new Error('topology focus Entity required');
  if(!Array.isArray(links)||!Number.isSafeInteger(pageSize)||pageSize<1)
    throw new Error('link topology requires explicit Link list and positive pageSize');
  const neighbors=[];
  const seen=new Set([focusRef]);
  for(const link of links){
    if(link.status!=='resolved')continue;
    if(typeRef!=='*'&&link.link_type_ref!==typeRef)continue;
    const a=link.from.entity_ref,b=link.to.entity_ref;
    const neighbor=a===focusRef?b:b===focusRef?a:null;
    if(!neighbor||seen.has(neighbor))continue;
    neighbors.push(neighbor);seen.add(neighbor);
  }
  const pages=Math.max(1,Math.ceil(neighbors.length/pageSize));
  const page=Math.max(0,Math.min(pages-1,Math.floor(requestedPage)||0));
  return {
    ref:focusRef,page,pages,page_size:pageSize,total_members:neighbors.length,
    refs:[focusRef,...neighbors.slice(page*pageSize,(page+1)*pageSize)],
    topology_type_ref:typeRef,
    source:'explicit_links',
  };
}
