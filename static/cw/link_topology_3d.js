// Pure 2D/3D canonical Link-topology projection. No synthetic hierarchies,
// inferred ownership, duplicated Entities or canonical writes. Link endpoint
// roles retain their explicit parent_ref -> child_ref representation.
import {ProjectionLanguage} from '../projection_language.js';
import {relationRuntimeKey} from '../cw_runtime_keys.js';

const MAX_VISIBLE_NODES=512;
export function canonicalLinkTypes(model){
  return [...new Set((model?.canonical_relation_records??[])
    .map(record=>record.link_type_ref)
    .filter(type=>typeof type==='string'&&type))].sort();
}
export function requireLinkTopology(model,topologyRef){
  if(typeof topologyRef!=='string'||!topologyRef.startsWith('link:')
    ||topologyRef.length<=5)throw Error('Expected explicit link:<type> topology');
  const type=topologyRef.slice(5);
  if(!canonicalLinkTypes(model).includes(type))
    throw Error('Canonical Link topology is unavailable: '+type);
  return type;
}
const nodeByRef=model=>new Map((model?.nodes??[])
  .filter(node=>node.semantic_node===true&&typeof node.canonical_ref==='string')
  .map(node=>[node.canonical_ref,node]));
const compareEdges=(a,b)=>a.property_owner_entity_ref.localeCompare(b.property_owner_entity_ref)
  ||a.property_id.localeCompare(b.property_id);

export function defaultLinkRoot(model,type){
  const nodes=nodeByRef(model);
  const records=(model.canonical_relation_records??[])
    .filter(r=>r.link_type_ref===type&&nodes.has(r.parent_endpoint?.entity_ref)
      &&nodes.has(r.child_endpoint?.entity_ref));
  if(!records.length)return nodes.keys().next().value??null;
  const targets=new Set(records.map(r=>r.child_endpoint.entity_ref));
  const root=records.map(r=>r.parent_endpoint.entity_ref)
    .find(ref=>!targets.has(ref));
  return root??records[0].parent_endpoint.entity_ref;
}
export function linkTopologyScene(model,{
  topology_ref,root_ref=null,depth=null,
}={}){
  if(model?.kind!=='cw_projection')throw Error('Canonical CW projection required');
  const type=requireLinkTopology(model,topology_ref);
  const byRef=nodeByRef(model);
  if(root_ref!==null&&!byRef.has(root_ref))
    throw Error('Canonical Link topology root does not resolve: '+root_ref);
  const root=root_ref??defaultLinkRoot(model,type);
  if(!root)return {kind:'repository_renderer_scene',source_id:model.source_id,
    nodes:[],links:[],topology_links:[],
    topology_kind:'canonical_link',topology_link_type:type,
    active_hierarchy_id:null,summary:model.summary};
  if(depth!==null&&(!Number.isInteger(depth)||depth<0||depth>32))
    throw Error('Link topology depth must be 0..32 or all');
  const relevant=(model.canonical_relation_records??[]).filter(record=>
    record.link_type_ref===type
    &&record.endpoint_resolution_state==='RESOLVED'
    &&byRef.has(record.parent_endpoint?.entity_ref)
    &&byRef.has(record.child_endpoint?.entity_ref)).sort(compareEdges);
  const outgoing=new Map([...byRef.keys()].map(ref=>[ref,[]]));
  for(const link of relevant)
    outgoing.get(link.parent_endpoint.entity_ref).push(link);
  const visible=new Map([[root,0]]);
  const queue=[root];
  let truncated=false;
  for(let cursor=0;cursor<queue.length;cursor++){
    const ref=queue[cursor];
    const level=visible.get(ref);
    if(depth!==null&&level>=depth)continue;
    for(const link of outgoing.get(ref)??[]){
      const next=link.child_endpoint.entity_ref;
      if(visible.has(next))continue;
      if(visible.size>=MAX_VISIBLE_NODES){truncated=true;continue;}
      visible.set(next,level+1);queue.push(next);
    }
  }
  const buckets=new Map();
  for(const [ref,level] of visible){
    if(!buckets.has(level))buckets.set(level,[]);
    buckets.get(level).push(ref);
  }
  const pointByRef=new Map();
  const orderedLevels=[...buckets.keys()].sort((a,b)=>a-b);
  for(const level of orderedLevels){
    const refs=buckets.get(level);
    refs.forEach((ref,index)=>{
      const spread=index-(refs.length-1)/2;
      pointByRef.set(ref,[spread*3.2,level*3.4,
        // Stable nonsemantic third-axis separation for 3D readability.
        (index%3-1)*1.6]);
    });
  }
  const halfSize=ProjectionLanguage.nodeHalfScale();
  const nodes=[...visible.keys()].map(ref=>{
    const node=byRef.get(ref);
    return {...node,render_id:node.projection_id,
      position:pointByRef.get(ref),half_size:[...halfSize]};
  });
  const toOverlay=record=>{
    const key=relationRuntimeKey(record);
    return {
      projection_id:'canonical-link:'+key,
      source_id:model.source_id,
      source_projection_id:byRef.get(record.parent_endpoint.entity_ref).projection_id,
      target_projection_id:byRef.get(record.child_endpoint.entity_ref).projection_id,
      link_kind:record.link_type_ref,ruleset_ref:record.ruleset_ref??null,
      relation_runtime_key:key,
      relation_owner_entity_ref:record.property_owner_entity_ref,
      relation_property_id:record.property_id,
      canonical_relation:true,semantic_status:'canonical',authority:'canonical',
    };
  };
  // The selected topology determines node membership and layout, but never
  // monopolizes overlay visibility. Other canonical Link types can be
  // displayed simultaneously on those exact same Entity identities.
  const links=(model.canonical_relation_records??[])
    .filter(record=>record.endpoint_resolution_state==='RESOLVED'
      &&visible.has(record.parent_endpoint?.entity_ref)
      &&visible.has(record.child_endpoint?.entity_ref))
    .sort(compareEdges).map(toOverlay);
  const topologyLinks=links.filter(link=>link.link_kind===type);
  return {
    kind:'repository_renderer_scene',source_id:model.source_id,
    nodes,links,
    // Layout remains bound to the explicitly selected topology, regardless
    // of independent per-Link visibility selections.
    topology_links:topologyLinks,active_hierarchy_id:null,
    hierarchy_kind:null,hierarchy_view:null,
    topology_kind:'canonical_link',topology_ref,
    topology_link_type:type,topology_root_ref:root,
    topology_depth:depth,topology_truncated:truncated,
    summary:model.summary,
  };
}
