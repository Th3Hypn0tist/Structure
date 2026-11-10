// Read-only hierarchy traversal over explicit Structure projection memberships
// or canonical Link Properties. Renderer positions and labels have no authority.
const limit=512;
const requireDepth=depth=>{
  if(!Number.isInteger(depth)||depth<0||depth>8)
    throw Error('Projection generations must be an integer 0..8');
};
const empty=()=>new Map();
const add=(map,a,b,record)=>{
  if(!map.has(a))map.set(a,[]);
  map.get(a).push({target_ref:b,...record});
};
export function structureTreeNodes(projection){
  const nodes=new Map();
  for(const node of projection?.nodes??[]){
    if(!node?.structural_ref)continue;
    nodes.set(node.structural_ref,{
      id:node.structural_ref,
      name:node.label??node.structural_ref,
      entity_type_ref:'STRUCTURETREE',
      status:'derived',properties:[],
      structural:true,
    });
  }
  return nodes;
}
function graphProjection(outgoing,root,page,depth,availableRefs){
  requireDepth(depth);
  if(!availableRefs.has(root))throw Error('Hierarchy root does not resolve');
  const direct=outgoing.get(root)??[];
  const pageSize=48;
  const pages=depth===0?1:Math.max(1,Math.ceil(direct.length/pageSize));
  const selectedPage=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));
  const roots=depth===0?[]:direct.slice(selectedPage*pageSize,(selectedPage+1)*pageSize);
  const refs=[root],seen=new Set(refs),depths={[root]:0},membership_edges=[],edgeSeen=new Set();
  const queue=[{ref:root,depth:0}];
  let truncated=false;
  for(let cursor=0;cursor<queue.length;cursor++){
    const parent=queue[cursor];
    if(parent.depth>=depth)continue;
    const children=parent.depth===0?roots:outgoing.get(parent.ref)??[];
    for(const edge of children){
      const ref=edge.target_ref;
      if(!availableRefs.has(ref)||ref===parent.ref)continue;
      const known=seen.has(ref);
      if(!known&&refs.length>=limit){truncated=true;continue;}
      if(!known){
        seen.add(ref);refs.push(ref);
        depths[ref]=parent.depth+1;
        queue.push({ref,depth:parent.depth+1});
      }
      const edgeId=JSON.stringify([parent.ref,ref,edge.owner_entity_ref??null,
        edge.property_ref??null,edge.member_ref??null]);
      if(!edgeSeen.has(edgeId)){
        edgeSeen.add(edgeId);
        membership_edges.push({source_ref:parent.ref,target_ref:ref,
          ...(edge.owner_entity_ref?{
            owner_entity_ref:edge.owner_entity_ref,
            property_ref:edge.property_ref,
            link_type_ref:edge.link_type_ref,
            ruleset_ref:edge.ruleset_ref,
            from:edge.from,
            to:edge.to,
          }:{}),
        });
      }
    }
  }
  return {ref:root,page:selectedPage,pages,page_size:pageSize,
    refs,depths,membership_edges,total_members:direct.length,
    visible_total:refs.length,generations:depth,truncated};
}
export function structureTreeView(projection,root,page=0,depth=1){
  const structure=(projection?.hierarchies??[]).find(h=>h.hierarchy_id==='structure_tree');
  if(!structure)throw Error('StructureTree hierarchy is unavailable');
  const virtual=structureTreeNodes(projection);
  const all=new Set((projection?.nodes??[]).map(n=>n.structural_ref??n.canonical_ref)
    .filter(x=>typeof x==='string'&&x));
  const outgoing=empty();
  for(const member of structure.memberships??[]){
    if(member.parent_ref!=null)add(outgoing,member.parent_ref,member.member_ref,{
      member_ref:member.member_ref,
    });
  }
  const defaultRoot=structure.memberships?.find(m=>m.parent_ref==null)?.member_ref;
  return {...graphProjection(outgoing,all.has(root)?root:defaultRoot,page,depth,all),
    source:'structure_tree',virtual};
}
export function canonicalLinkHierarchyView(links,entityRefs,root,type='*',page=0,depth=1){
  const all=new Set(entityRefs);
  const outgoing=empty();
  for(const link of links){
    if(link.status!=='resolved'||(type!=='*'&&link.link_type_ref!==type))continue;
    const a=link.from.entity_ref,b=link.to.entity_ref;
    if(!all.has(a)||!all.has(b)||a===b)continue;
    add(outgoing,a,b,{
      owner_entity_ref:link.owner_entity_ref,
      property_ref:link.property_ref,
      link_type_ref:link.link_type_ref,
      ruleset_ref:link.ruleset_ref,
      from:link.from,to:link.to,
    });
  }
  return {...graphProjection(outgoing,root,page,depth,all),
    source:'canonical_link_hierarchy',topology_type_ref:type};
}
