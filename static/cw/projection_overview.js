// Noncanonical, read-only simultaneous Projection overview.
// Canonical semantics, hierarchy traversal and layout remain owned by existing modules.
import { projectWebSvgLayout } from '../websvg/layout/projections.js';
import { modelClosureView } from './model_projection.js';
import { structureTreeView, canonicalLinkHierarchyView } from './hierarchy_projection.js';
import { visibleCanonicalLinks } from './link_projection.js';

const NS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={})=>{
  const node=document.createElementNS(NS,tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,String(value));
  return node;
};
const validRef=(navigation,projectionModel,topology,ref)=>{
  if(topology==='structure_tree'){
    const valid=new Set((projectionModel?.nodes??[])
      .map(node=>node.structural_ref??node.canonical_ref).filter(Boolean));
    return valid.has(ref);
  }
  return navigation.byRef.has(ref);
};
const fallback=(navigation,projectionModel,topology)=>{
  if(topology==='structure_tree')return projectionModel?.structure_tree?.root_ref??null;
  if(topology==='members')return navigation.roots[0]??navigation.absRefs[0]??null;
  return navigation.byRef.keys().next().value??null;
};
export function projectionOverviewScene({
  instance,sourceId,document:canonical,navigation,projectionModel,links,views,
}){
  if(!instance || !canonical || !navigation)throw Error('Projection overview requires CW and instance');
  const topology=String(instance.topology??'model');
  const layout=String(instance.layout??'hierarchy');
  const focus=validRef(navigation,projectionModel,topology,instance.focus)
    ?instance.focus:fallback(navigation,projectionModel,topology);
  if(!focus)throw Error('Projection '+instance.id+' has no resolvable root');
  const page=Math.max(0,Math.floor(Number(instance.page)||0));
  const key=JSON.stringify([sourceId,instance.id,focus,page,topology,layout]);
  const settings=views.get(key)??{};
  const depth=settings.generations??1;
  const view=topology==='model'
    ?modelClosureView(canonical,focus,page)
    :topology==='members'
      ?navigation.view(focus,page,depth)
      :topology==='structure_tree'
        ?structureTreeView(projectionModel,focus,page,depth)
        :topology.startsWith('link:')
          ?canonicalLinkHierarchyView(links,navigation.byRef.keys(),focus,
            topology.slice(5),page,depth)
          :null;
  if(!view)throw Error('Unknown Projection topology: '+topology);
  const visible=new Set(view.refs);
  const geometry=projectWebSvgLayout({
    projection:layout,root:view.ref,members:view.refs.filter(ref=>ref!==view.ref),
    positions:settings.positions??{},nodeModes:settings.nodeModes??{},
    offset:settings.offset??[0,0],side:settings.side??'right',
    layoutMode:settings.layoutMode??null,arrayWidth:settings.arrayWidth??4,
    membershipEdges:topology==='model'?undefined:view.membership_edges,
    depths:topology==='model'?undefined:view.depths,
    links:links.filter(link=>link.status==='resolved'
      &&link.link_type_ref==='flow'
      &&visible.has(link.from.entity_ref)&&visible.has(link.to.entity_ref)),
    entities:Object.fromEntries(view.refs.map(ref=>[ref,
      navigation.byRef.get(ref)??view.virtual?.get(ref)])),
    timeBindings:settings.timeBindings??{},
  });
  const overlays=instance.showLinks===false?[]:
    visibleCanonicalLinks(links,view.refs,
      instance.linkFilter&&instance.linkFilter!=='*'?[instance.linkFilter]:null)
    .map(link=>({source_ref:link.from.entity_ref,
      target_ref:link.to.entity_ref,link_type_ref:link.link_type_ref}))
    .filter(edge=>geometry.nodes.has(edge.source_ref)&&geometry.nodes.has(edge.target_ref));
  return {id:instance.id,name:instance.name,layout,topology,root:view.ref,
    geometry,overlays,view,
    labels:new Map(view.refs.map(ref=>[ref,
      navigation.byRef.get(ref)?.name??view.virtual?.get(ref)?.name??ref]))};
}

export function renderProjectionOverviewCard(scene,onActivate){
  const card=document.createElement('button');
  card.type='button';
  card.className='cw2d-overview-card';
  card.dataset.projectionId=scene.id;
  card.title='Activate Projection '+scene.name;
  const heading=document.createElement('span');
  heading.className='cw2d-overview-heading';
  heading.textContent=scene.name+' · '+scene.layout+' · '+scene.topology;
  card.append(heading);
  const drawing=svg('svg',{class:'cw2d-overview-svg',role:'img',
    'aria-label':scene.name+' Projection overview'});
  const nodes=[...scene.geometry.nodes.values()];
  if(!nodes.length){card.append(drawing);return card;}
  const minX=Math.min(...nodes.map(n=>n.x-n.w/2))-45;
  const maxX=Math.max(...nodes.map(n=>n.x+n.w/2))+45;
  const minY=Math.min(...nodes.map(n=>n.y-n.h/2))-40;
  const maxY=Math.max(...nodes.map(n=>n.y+n.h/2))+40;
  drawing.setAttribute('viewBox',
    [minX,minY,Math.max(280,maxX-minX),Math.max(180,maxY-minY)].join(' '));
  for(const edge of scene.geometry.membershipEdges?scene.geometry.edges:[]){
    drawing.append(svg('line',{x1:edge.from[0],y1:edge.from[1],
      x2:edge.to[0],y2:edge.to[1],class:'cw2d-overview-membership'}));
  }
  for(const edge of scene.overlays){
    const a=scene.geometry.nodes.get(edge.source_ref);
    const b=scene.geometry.nodes.get(edge.target_ref);
    if(a&&b)drawing.append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,
      class:'cw2d-overview-link'}));
  }
  for(const node of nodes){
    const group=svg('g',{transform:'translate('+node.x+' '+node.y+')'});
    group.append(svg('rect',{x:-node.w/2,y:-node.h/2,width:node.w,height:node.h,
      rx:7,class:'cw2d-overview-node'}));
    const label=svg('text',{x:0,y:4,'text-anchor':'middle',
      class:'cw2d-overview-text'});
    const name=scene.labels.get(node.ref)??node.ref;
    label.textContent=name.length>24?name.slice(0,23)+'…':name;
    group.append(label);
    const tip=svg('title');tip.textContent=node.ref;group.append(tip);
    drawing.append(group);
  }
  card.append(drawing);
  if(scene.view.truncated){
    const note=document.createElement('small');
    note.textContent='Limited to 512 visible nodes';
    card.append(note);
  }
  card.addEventListener('click',onActivate);
  return card;
}
