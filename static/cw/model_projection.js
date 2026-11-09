// A navigation fallback for canonical packages without #ABS MEMBERS headings.
// Model closure membership is explicit: document.entities[] is the authoritative
// active closure. No synthetic root Entity, owner, MEMBER, or Link is produced.
export function modelClosureView(document, focusRef, requestedPage=0, pageSize=48){
  if(!Array.isArray(document?.entities))throw new Error('Canonical Model entities[] required');
  const refs=document.entities.map(e=>e?.id);
  if(refs.some(id=>typeof id!=='string'||!id)||new Set(refs).size!==refs.length)
    throw new Error('Model closure requires unique canonical Entity ids');
  if(!refs.includes(focusRef))throw new Error('Model focus must be a canonical Entity');
  if(!Number.isSafeInteger(pageSize)||pageSize<1)throw new Error('Positive pageSize required');
  const others=refs.filter(ref=>ref!==focusRef);
  const pages=Math.max(1,Math.ceil(others.length/pageSize));
  const page=Math.max(0,Math.min(pages-1,Math.floor(requestedPage)||0));
  return {
    ref:focusRef,source:'canonical_model_closure',
    page,pages,page_size:pageSize,total_members:others.length,
    refs:[focusRef,...others.slice(page*pageSize,(page+1)*pageSize)],
  };
}
