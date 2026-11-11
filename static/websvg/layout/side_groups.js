// Pure WebSVG projection geometry: parent-side child groups and node-local
// Auto Align. The caller supplies observed edges; no hierarchy is inferred
// from geometry and no canonical document is written.
import { AutoAlignLayout } from './auto_align.js';

const SIDES=new Set(['left','right','top','bottom']);
const pair=value=>Array.isArray(value)&&value.length===2
  &&value.every(n=>typeof n==='number'&&Number.isFinite(n));
const component=(node,axis)=>axis==='x'?node.x:node.y;
const port=(node,side)=>{
  if(side==='left')return [node.x-node.w/2,node.y];
  if(side==='right')return [node.x+node.w/2,node.y];
  if(side==='top')return [node.x,node.y-node.h/2];
  return [node.x,node.y+node.h/2];
};
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2
  &&Math.abs(a.y-b.y)<(a.h+b.h)/2;

export function applySideGroupLayout(geometry,{
  root,membershipEdges=[],positions={},nodeModes={},
  childGroupPositions={},outputAnchors={},childOrders={},side='right',
}={}){
  const original=geometry?.nodes;
  if(!(original instanceof Map)||!Array.isArray(membershipEdges)
      ||!membershipEdges.length)return {...geometry,groupShifts:new Map()};
  if(!SIDES.has(side))throw Error('Side group requires a valid layout side');
  const refs=[...original.keys()],visible=new Set(refs);
  const adjacency=new Map(refs.map(ref=>[ref,[]]));
  const edgeSeen=new Set();
  for(const edge of membershipEdges){
    const a=edge.source_ref,b=edge.target_ref;
    if(!visible.has(a)||!visible.has(b)||a===b)continue;
    const key=JSON.stringify([a,b]);
    if(edgeSeen.has(key))continue;
    edgeSeen.add(key);
    adjacency.get(a).push(b);
  }
  // Presentation only: a stable spanning forest for DAGs/cycles/multi-parent
  // graphs. Full observed edges remain in geometry.edges and CW Link overlays.
  const parentByChild=new Map(),seen=new Set();
  const walk=start=>{
    if(seen.has(start))return;
    seen.add(start);const queue=[start];
    for(let n=0;n<queue.length;n++){
      const parent=queue[n];
      for(const child of adjacency.get(parent)??[]){
        if(seen.has(child))continue;
        seen.add(child);parentByChild.set(child,parent);queue.push(child);
      }
    }
  };
  if(visible.has(root))walk(root);
  for(const ref of refs)walk(ref);

  const grouped=new Map();
  const groupKey=(parent,orientation)=>JSON.stringify([parent,orientation]);
  for(const child of refs){
    const parent=parentByChild.get(child);
    if(!parent)continue;
    const orientation=outputAnchors?.[child]??side;
    if(!SIDES.has(orientation))throw Error('Invalid authored output anchor for '+child);
    const key=groupKey(parent,orientation);
    if(!grouped.has(key))grouped.set(key,{parent,side:orientation,children:[]});
    grouped.get(key).children.push(child);
  }
  for(const group of grouped.values()){
    const order=childOrders?.[group.parent]?.[group.side];
    if(!Array.isArray(order))continue;
    const ranks=new Map(order.map((ref,index)=>[ref,index]));
    const previous=new Map(group.children.map((ref,index)=>[ref,index]));
    group.children.sort((a,b)=>(ranks.get(a)??Infinity)-(ranks.get(b)??Infinity)
      ||previous.get(a)-previous.get(b));
  }

  const resolved=new Map(),groupShifts=new Map(),handles=[];
  const roots=refs.filter(ref=>!parentByChild.has(ref));
  const place=parent=>{
    const parentNode=original.get(parent);
    const placedParent=resolved.get(parent);
    if(!parentNode||!placedParent)return;
    const inherited=[
      placedParent.x-parentNode.x,placedParent.y-parentNode.y,
    ];
    for(const orientation of SIDES){
      const group=grouped.get(groupKey(parent,orientation));
      if(!group||!group.children.length)continue;
      const shift=childGroupPositions?.[parent]?.[orientation]??[0,0];
      if(!pair(shift))throw Error('Invalid parent-side group translation: '+parent+'/'+orientation);
      const siblings=group.children;
      const axis=AutoAlignLayout.siblingAxis(orientation);
      const idx=axis==='x'?0:1;
      const members=siblings.map(ref=>{
        const node=original.get(ref);
        return {id:ref,w:node.w,h:node.h,
          auto_align_enabled:nodeModes?.[ref]!==false};
      });
      const authored=siblings.map(ref=>{
        const node=original.get(ref);
        const saved=positions?.[ref];
        return pair(saved)?saved:[node.x,node.y];
      });
      const defaults=siblings.map(ref=>component(original.get(ref),axis));
      const solved=AutoAlignLayout.interpolateAlignedAxis(
        members,authored,defaults,orientation);
      const placed=[];
      for(const [index,ref] of siblings.entries()){
        const base=original.get(ref);
        const alignedDelta=nodeModes?.[ref]===false?0
          :solved[index]-component(base,axis);
        const inheritedShift=[inherited[0]+shift[0],inherited[1]+shift[1]];
        const node={...base,
          x:base.x+inheritedShift[0]+(idx===0?alignedDelta:0),
          y:base.y+inheritedShift[1]+(idx===1?alignedDelta:0)};
        groupShifts.set(ref,inheritedShift);
        resolved.set(ref,node);placed.push(node);
      }
      // Fixed anchors remain fixed. If the explicitly authored positions
      // cannot avoid overlaps, reject geometry rather than silently moving
      // user coordinates or changing canonical topology.
      for(let a=0;a<placed.length;a++)for(let b=a+1;b<placed.length;b++){
        if(overlap(placed[a],placed[b]))
          throw Error('Side group geometry overlaps: '+
            siblings[a]+' / '+siblings[b]+' ('+parent+'/'+orientation+')');
      }
      const p=placedParent;
      const handle=port(p,orientation);
      const normal=orientation==='left'?[-1,0]:orientation==='right'?[1,0]
        :orientation==='top'?[0,-1]:[0,1];
      handles.push({parent_ref:parent,side:orientation,
        x:handle[0]+normal[0]*42+shift[0],
        y:handle[1]+normal[1]*42+shift[1]});
      for(const ref of siblings)place(ref);
    }
  };
  for(const ref of roots){
    resolved.set(ref,{...original.get(ref)});
    groupShifts.set(ref,[0,0]);place(ref);
  }
  const edges=(geometry.edges??[]).map(edge=>{
    const from=resolved.get(edge.source_ref),to=resolved.get(edge.target_ref);
    if(!from||!to)return edge;
    const orientation=outputAnchors?.[edge.target_ref]??edge.side??side;
    const selected=SIDES.has(orientation)?orientation:side;
    return {...edge,from:port(from,selected),
      to:port(to,opposite[selected]),side:selected};
  });
  return {...geometry,nodes:resolved,edges,handles,groupShifts,
    parentByChild,sideGroups:[...grouped.values()].map(group=>({...group})),
    multiGeneration:geometry.multiGeneration||membershipEdges.length>0};
}
