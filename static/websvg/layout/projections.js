// Generic WebSVG projection geometry. No CW, Ruleset or persistence authority.
// A caller supplies explicit Entity refs, directed edges, presentation settings,
// and optionally explicitly bound times. There is one visual grammar, not five
// competing editors/documents. Node identity is always the supplied Entity ref.
import { treeLayout } from './tree.js';

// "mindmap" is the obsolete General-node naming in the retired SSVG path,
 // not a new layout category. Its old 2D geometry stays readable only for
 // previously persisted Projection instances; it is no longer offered as
 // an authorable layout.
export const LEGACY_GENERAL_VIEW_ID = 'mindmap';
export const WEB_SVG_PROJECTIONS = Object.freeze([
  { id: 'hierarchy', label: 'Hierarchy', sources: ['members', 'link'] },
  { id: 'flowchart', label: 'Flowchart', sources: ['link'] },
  { id: 'matrix', label: 'Matrix', sources: ['members', 'link'] },
  { id: 'relational_schema', label: 'Relational Schema', sources: ['members', 'link'] },
  { id: 'timeline', label: 'Timeline', sources: ['explicit_time'] },
]);
export const WEB_SVG_PROJECTION_IDS = Object.freeze(
  WEB_SVG_PROJECTIONS.map(record => record.id));
export const isRestorableWebSvgProjection = id =>
  WEB_SVG_PROJECTION_IDS.includes(id)||id===LEGACY_GENERAL_VIEW_ID;

const has = (obj,key) => Object.prototype.hasOwnProperty.call(obj??{},key);
const SIDES = ['top','right','bottom','left'];
const finitePair = (value,label) => {
  if(!Array.isArray(value)||value.length!==2||value.some(n=>typeof n!=='number'||!Number.isFinite(n)))
    throw new Error(label+' requires two finite coordinates');
  return value;
};
const port = (node,side) => {
  if(side==='left')return [node.x-node.w/2,node.y];
  if(side==='right')return [node.x+node.w/2,node.y];
  if(side==='top')return [node.x,node.y-node.h/2];
  return [node.x,node.y+node.h/2];
};
const mirror = side => ({left:'right',right:'left',top:'bottom',bottom:'top'})[side];
const makeNode = (ref,x,y,w,h,authored=false) =>
  ({ref,x,y,w,h,authored,auto_align_enabled:!authored});
const place = (record,positions,nodeModes) => {
  const requested=positions[record.ref];
  if(requested==null)return record;
  finitePair(requested,'authored node position');
  const auto=nodeModes[record.ref]!==false;
  return {...record,x:auto?record.x:requested[0],y:auto?record.y:requested[1],
    authored:true,auto_align_enabled:auto};
};
// For a MEMBERS sibling sequence, Auto Align may solve only its sibling axis.
// The user's coordinate on the orthogonal axis remains authored even when ON.
const placeSibling = (record,positions,nodeModes,siblingAxis) => {
  const requested=positions[record.ref];
  if(requested==null)return record;
  finitePair(requested,'authored sibling position');
  const auto=nodeModes[record.ref]!==false;
  return {...record,
    x:auto&&siblingAxis==='x'?record.x:requested[0],
    y:auto&&siblingAxis==='y'?record.y:requested[1],
    authored:true,auto_align_enabled:auto};
};
const standardResult=(nodes,{root,side='right',membershipEdges=true,notice=null,
  timeAxis=null,handles=[]}={})=>{
  const r=nodes.get(root);
  const origin=port(r,side);
  const distance=side==='left'?-60:side==='right'?60:0;
  const yDistance=side==='top'?-60:side==='bottom'?60:0;
  const junction=[origin[0]+distance,origin[1]+yDistance];
  const toSide=mirror(side);
  const edges=membershipEdges
    ? [...nodes.keys()].filter(ref=>ref!==root).map(ref=>({
        source_ref:root,target_ref:ref,from:junction,to:port(nodes.get(ref),toSide),side,
      }))
    : [];
  return {nodes,origin,junction,edges,side,targetSide:toSide,
    membershipEdges,notice,timeAxis,handles};
};
const validate=(input)=>{
  if(!isRestorableWebSvgProjection(input.projection))
    throw new Error('Unknown WebSVG projection: '+String(input.projection));
  if(typeof input.root!=='string'||!input.root)
    throw new Error('Projection requires canonical root ref');
  if(!Array.isArray(input.members)
    ||new Set(input.members).size!==input.members.length
    ||input.members.includes(input.root))
    throw new Error('Projection requires distinct non-root Entity refs');
  if(!SIDES.includes(input.side??'right'))throw new Error('Unknown orientation');
  finitePair(input.offset??[0,0],'layout offset');
};

// Historical General-node arrangement, retained only to load saved views.
function legacyGeneralArrangement(input){
  const {root,members,positions={},nodeModes={},offset=[0,0]}=input;
  const rootCoords=positions[root]??[0,0];
  finitePair(rootCoords,'root');
  const nodes=new Map([[root,makeNode(root,...rootCoords,210,66)]]);
  const left=members.filter((_,i)=>i%2===0);
  const right=members.filter((_,i)=>i%2!==0);
  for(const [i,ref] of members.entries()){
    const isLeft=i%2===0;
    const branch=isLeft?left:right;
    const index=branch.indexOf(ref);
    const y=(index-(branch.length-1)/2)*100+rootCoords[1]+offset[1];
    const x=rootCoords[0]+(isLeft?-330:330)+(isLeft?-offset[0]:offset[0]);
    nodes.set(ref,place(makeNode(ref,x,y,210,66),positions,nodeModes));
  }
  const r=nodes.get(root);
  const junction=[r.x+155+offset[0],r.y+offset[1]];
  const edges=members.map((ref,i)=>{
    const leftSide=i%2===0;
    return {
      source_ref:root,target_ref:ref,
      from:port(r,leftSide?'left':'right'),
      to:port(nodes.get(ref),leftSide?'right':'left'),
      side:leftSide?'left':'right',
    };
  });
  return {nodes,edges,side:'right',targetSide:'left',
    origin:port(r,'right'),junction,membershipEdges:true,
    handles:[{side:'left',x:r.x-155-offset[0],y:r.y+offset[1]},
      {side:'right',x:junction[0],y:junction[1]}]};
}

// Multi-generation presentation tree. The caller supplies observed edges;
 // no inferred parenthood, synthetic link, or semantic mutation is allowed.
function membershipGenerations(input,asMindmap){
  const {root,members,positions={},nodeModes={},offset=[0,0],
    side='right',membershipEdges=[],depths={}}=input;
  const all=[root,...members],visible=new Set(all);
  const rootCoords=positions[root]??[0,0];
  finitePair(rootCoords,'root');
  const adjacency=new Map(all.map(ref=>[ref,[]]));
  const parent=new Map();
  const realEdges=[];
  for(const e of membershipEdges){
    if(!visible.has(e.source_ref)||!visible.has(e.target_ref)
      ||e.source_ref===e.target_ref)continue;
    adjacency.get(e.source_ref).push(e.target_ref);
    realEdges.push(e);
    if(!parent.has(e.target_ref)&&e.target_ref!==root)
      parent.set(e.target_ref,e.source_ref);
  }
  const layers=new Map([[0,[root]]]);
  for(const ref of members){
    const depth=Number.isInteger(depths[ref])?depths[ref]:1;
    if(!layers.has(depth))layers.set(depth,[]);
    layers.get(depth).push(ref);
  }
  const nodes=new Map([[root,makeNode(root,rootCoords[0],rootCoords[1],210,66)]]);
  const horizontal=side==='right'||side==='left';
  const sign=side==='left'||side==='top'?-1:1;
  const siblings=adjacency.get(root);
  const branchSide=new Map(),sideLayers=new Map();
  if(asMindmap){
    for(const ref of members){
      let ancestor=ref,guard=0;
      while(parent.has(ancestor)&&parent.get(ancestor)!==root&&guard++<all.length)
        ancestor=parent.get(ancestor);
      const branchIndex=siblings.indexOf(ancestor);
      const branch=branchIndex<0?members.indexOf(ref):branchIndex;
      const isLeft=branch%2===0;
      branchSide.set(ref,isLeft);
      const key=(isLeft?'left:':'right:')+(depths[ref]??1);
      if(!sideLayers.has(key))sideLayers.set(key,[]);
      sideLayers.get(key).push(ref);
    }
  }
  for(const ref of members){
    const depth=Number.isInteger(depths[ref])?depths[ref]:1;
    let x,y;
    if(asMindmap){
      const isLeft=branchSide.get(ref);
      const sideMembers=sideLayers.get((isLeft?'left:':'right:')+depth);
      const lane=sideMembers.indexOf(ref);
      x=rootCoords[0]+(isLeft?-1:1)*(depth*320+offset[0]);
      y=rootCoords[1]+(lane-(sideMembers.length-1)/2)*105+offset[1];
    }else{
      const level=layers.get(depth);
      const lane=level.indexOf(ref);
      const span=(lane-(level.length-1)/2)*105;
      x=rootCoords[0]+(horizontal?sign*depth*320:span)+offset[0];
      y=rootCoords[1]+(horizontal?span:sign*depth*160)+offset[1];
    }
    nodes.set(ref,placeSibling(makeNode(ref,x,y,210,66),positions,nodeModes,
      (asMindmap||horizontal)?'y':'x'));
  }
  const edges=realEdges.map(({source_ref,target_ref})=>{
    const a=nodes.get(source_ref),b=nodes.get(target_ref);
    const selectedSide=asMindmap
      ?(b.x<a.x?'left':'right'):side;
    return {source_ref,target_ref,from:port(a,selectedSide),
      to:port(b,mirror(selectedSide)),side:selectedSide};
  });
  const r=nodes.get(root);
  const junction=[r.x+155+offset[0],r.y+offset[1]];
  const handles=asMindmap
    ?[{side:'left',x:r.x-155-offset[0],y:r.y+offset[1]},
      {side:'right',x:junction[0],y:junction[1]}]
    :[];
  return {nodes,edges,origin:port(r,side),junction,side,
    targetSide:mirror(side),membershipEdges:true,handles,
    multiGeneration:true};
}

function flowchart(input){
  const {root,members,positions={},nodeModes={},offset=[0,0],side='right',
    links=[]}=input;
  const all=[root,...members],allowed=new Set(all);
  const outgoing=new Map(all.map(ref=>[ref,[]]));
  const indegree=new Map(all.map(ref=>[ref,0]));
  const seenPairs=new Set();
  for(const edge of links){
    if(edge.status!=='resolved'||edge.link_type_ref!=='flow')continue;
    const a=edge.from?.entity_ref,b=edge.to?.entity_ref;
    if(!allowed.has(a)||!allowed.has(b)||a===b)continue;
    const key=JSON.stringify([a,b]);
    if(seenPairs.has(key))continue;
    seenPairs.add(key);
    outgoing.get(a).push(b);
    indegree.set(b,indegree.get(b)+1);
  }
  // Graph traversal computes an acyclic *visual spanning forest*. All original
  // canonical Links remain untouched and are rendered by the caller, including
  // multi-input and back edges. No event/cause semantics are synthesized here.
  const depth=new Map(),queue=[];
  function enqueue(seed){
    if(depth.has(seed))return;
    depth.set(seed,0);queue.push(seed);
    while(queue.length){
      const parent=queue.shift();
      for(const next of outgoing.get(parent)){
        if(depth.has(next))continue;
        depth.set(next,depth.get(parent)+1);
        queue.push(next);
      }
    }
  }
  for(const ref of all){if(indegree.get(ref)===0)enqueue(ref);}
  for(const ref of all)enqueue(ref); // cycles have deterministic fallback seeds
  const layers=new Map();
  for(const ref of all){
    const layer=depth.get(ref);
    if(!layers.has(layer))layers.set(layer,[]);
    layers.get(layer).push(ref);
  }
  const horizontal=side==='left'||side==='right';
  const sign=side==='left'||side==='top'?-1:1;
  const nodes=new Map();
  const rootCoords=positions[root]??[0,0];
  finitePair(rootCoords,'root');
  for(const [layer,refs] of layers){
    refs.forEach((ref,index)=>{
      const span=(index-(refs.length-1)/2)*110;
      const x=rootCoords[0]+offset[0]+(horizontal?sign*layer*300:span);
      const y=rootCoords[1]+offset[1]+(horizontal?span:sign*layer*135);
      const entry=ref===root
        ? makeNode(ref,rootCoords[0],rootCoords[1],210,66)
        : place(makeNode(ref,x,y,210,66),positions,nodeModes);
      nodes.set(ref,entry);
    });
  }
  // Preserve caller order of supplied canonical refs.
  const ordered=new Map(all.map(ref=>[ref,nodes.get(ref)]));
  return standardResult(ordered,{root,side,membershipEdges:false,
    notice:seenPairs.size===0?'No explicit directed Link endpoints in this view':null});
}

function grid(input,showSchema){
  const {root,members,positions={},nodeModes={},offset=[0,0],
    arrayWidth=4,entities={}}=input;
  if(!Number.isSafeInteger(arrayWidth)||arrayWidth<1||arrayWidth>128)
    throw new Error('Grid width must be 1..128');
  const rootCoords=positions[root]??[0,0];
  finitePair(rootCoords,'root');
  const width=showSchema?275:210;
  const height=ref=>showSchema
    ? 72+Math.min(8,entities[ref]?.properties?.length??0)*17
    : 66;
  const nodes=new Map([[root,makeNode(root,rootCoords[0],rootCoords[1],
    width,height(root))]]);
  const stepY=showSchema?265:110;
  members.forEach((ref,i)=>{
    const col=i%arrayWidth,row=Math.floor(i/arrayWidth);
    const x=rootCoords[0]+(col-(Math.min(arrayWidth,members.length)-1)/2)*(width+40)+offset[0];
    const y=rootCoords[1]+200+row*stepY+offset[1];
    nodes.set(ref,place(makeNode(ref,x,y,width,height(ref)),positions,nodeModes));
  });
  return standardResult(nodes,{root,side:'bottom',membershipEdges:false});
}

const EXACT_DATE=/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/;
export function parseBoundTime(value){
  if(typeof value!=='string'||!EXACT_DATE.test(value))return null;
  const time=Date.parse(value);
  if(!Number.isFinite(time))return null;
  // Date.parse normalizes invalid calendar days; reject those explicitly.
  if(value.length===10&&new Date(time).toISOString().slice(0,10)!==value)return null;
  return time;
}
function timeline(input){
  const {root,members,positions={},nodeModes={},offset=[0,0],
    timeBindings={}}=input;
  const rootCoords=positions[root]??[0,0];
  finitePair(rootCoords,'root');
  const nodes=new Map([[root,makeNode(root,...rootCoords,210,66)]]);
  const timed=members.map(ref=>({ref,t:parseBoundTime(timeBindings[ref])}))
    .filter(record=>record.t!==null)
    .sort((a,b)=>a.t-b.t||members.indexOf(a.ref)-members.indexOf(b.ref));
  const untimed=members.filter(ref=>!timed.some(r=>r.ref===ref));
  const min=timed.length?timed[0].t:null,max=timed.length?timed[timed.length-1].t:null;
  timed.forEach(({ref,t},index)=>{
    const x=min===max?0:((t-min)/(max-min)-0.5)*Math.max(400,timed.length*110);
    const y=rootCoords[1]+240+(index%2)*115+offset[1];
    nodes.set(ref,place(makeNode(ref,rootCoords[0]+x+offset[0],y,210,66),
      positions,nodeModes));
  });
  untimed.forEach((ref,index)=>{
    // Unbound items are in a separate unplaced tray, NOT silently timestamped.
    const x=rootCoords[0]+(index%4-1.5)*240+offset[0];
    const y=rootCoords[1]+630+Math.floor(index/4)*105+offset[1];
    nodes.set(ref,place(makeNode(ref,x,y,210,66),positions,nodeModes));
  });
  return standardResult(nodes,{root,side:'bottom',membershipEdges:false,
    notice:!timed.length?'No explicit temporal bindings; timeline positions unknown'
      :untimed.length+' Entities have no explicit temporal binding',
    timeAxis:{bound:timed.map(({ref,t})=>({ref,time:t})),
      unbound:untimed,min,max}});
}

export function projectWebSvgLayout(raw){
  const input={...raw,projection:raw?.projection??'hierarchy'};
  validate(input);
  if(input.projection==='hierarchy'){
    if(input.membershipEdges?.some(e=>e.source_ref!==input.root))
      return membershipGenerations(input,false);
    return {...treeLayout(input),membershipEdges:true,handles:[]};
  }
  if(input.projection==='mindmap'){
    if(input.membershipEdges?.some(e=>e.source_ref!==input.root))
      return membershipGenerations(input,true);
    return legacyGeneralArrangement(input);
  }
  if(input.projection==='flowchart')return flowchart(input);
  if(input.projection==='matrix')return grid(input,false);
  if(input.projection==='relational_schema')return grid(input,true);
  return timeline(input);
}
