// Derived four-way hierarchy navigation over exact CW identities.
// Topology membership is read-only; projection focus/context is UI state.
export function navigationRelations({topology,document,projectionModel,links}){
  const edges=[];
  if(topology==='structure_tree'){
    const hierarchy=(projectionModel?.hierarchies??[])
      .find(item=>item.hierarchy_id==='structure_tree');
    for(const m of hierarchy?.memberships??[]){
      if(typeof m.parent_ref==='string'&&typeof m.member_ref==='string')
        edges.push([m.parent_ref,m.member_ref]);
    }
  }else if(topology==='members'||topology.startsWith('members:')){
    for(const entity of document?.entities??[]){
      const property=(entity.properties??[]).find(p=>
        p.id==='MEMBERS'&&p.property_type_ref==='members');
      for(const child of property?.value?.member_refs??[]){
        if(typeof child==='string')edges.push([entity.id,child]);
      }
    }
  }else if(topology.startsWith('link:')){
    const type=topology.slice(5);
    for(const link of links??[]){
      if(link.status!=='resolved'||(type!=='*'&&link.link_type_ref!==type))continue;
      const parent=link.from?.entity_ref,child=link.to?.entity_ref;
      if(typeof parent==='string'&&typeof child==='string')
        edges.push([parent,child]);
    }
  }
  const children=new Map(),parents=new Map();
  for(const [a,b] of edges){
    if(a===b)continue;
    if(!children.has(a))children.set(a,[]);
    if(!parents.has(b))parents.set(b,[]);
    if(!children.get(a).includes(b))children.get(a).push(b);
    if(!parents.get(b).includes(a))parents.get(b).push(a);
  }
  return {children,parents};
}

export function navigationCandidates(relations,ref,direction,contextParent=null){
  const {children,parents}=relations;
  if(direction==='up')
    return {refs:[...(children.get(ref)??[])],parent:ref};
  if(direction==='down')
    return {refs:[...(parents.get(ref)??[])],parent:null};
  if(direction!=='left'&&direction!=='right')return {refs:[],parent:contextParent};
  const owners=parents.get(ref)??[];
  if(contextParent!==null&&!owners.includes(contextParent))contextParent=null;
  if(contextParent===null){
    if(owners.length>1)return {refs:[],parent:null,parentChoices:[...owners]};
    contextParent=owners[0]??null;
  }
  if(contextParent===null)return {refs:[],parent:null};
  const siblings=children.get(contextParent)??[];
  const index=siblings.indexOf(ref);
  return {refs:index<0?[]:siblings.slice(index+(direction==='left'?-1:1),
    index+(direction==='left'?0:2)),parent:contextParent};
}
