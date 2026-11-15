// Noncanonical, read-only simultaneous Projection overview.
// Canonical semantics, hierarchy traversal and layout remain owned by existing modules.
import { projectWebSvgLayout } from '../websvg/layout/projections.js';
import { applySideGroupLayout } from '../websvg/layout/side_groups.js';
import { modelClosureView } from './model_projection.js';
import { structureTreeView, canonicalLinkHierarchyView } from './hierarchy_projection.js';
import { visibleCanonicalLinks } from './link_projection.js';
import { ProjectionComposition } from '../projection_composition.js';
import { flowVisualProfile } from './flow_projection.js';
import { flowReadiness } from './flow_readiness.js';
import { decisionPortLayout } from './decision_ports.js';
import { verticalSortMembers, EVENT_CAUSAL_LINK_TYPES } from './vertical_sort.js';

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
  if(topology.startsWith('members:'))
    return topology.slice('members:'.length);
  if(topology==='members')return navigation.roots[0]??navigation.absRefs[0]??null;
  return navigation.byRef.keys().next().value??null;
};
export function projectionOverviewScene({
  instance,sourceId,document:canonical,navigation,projectionModel,links,views,
  ordinal=0,runtimeValues=null,
}){
  if(!instance || !canonical || !navigation)throw Error('Projection overview requires CW and instance');
  const topology=String(instance.topology??'model');
  if(topology==='structure_tree')
    throw Error('StructureTree is 3D-only; 2D overview is not supported');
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
    :(topology==='members'||topology.startsWith('members:'))
      ?navigation.view(focus,page,depth)
      :topology==='structure_tree'
        ?structureTreeView(projectionModel,focus,page,depth)
        :topology.startsWith('link:')
          ?canonicalLinkHierarchyView(links,navigation.byRef.keys(),focus,
            topology.slice(5),page,depth)
          :null;
  if(!view)throw Error('Unknown Projection topology: '+topology);
  const visible=new Set(view.refs);
  // Sort choice and visible relation layers are orthogonal: hidden links may
  // still provide ordering without making the canonical Link visible.
  const members=verticalSortMembers(view.refs,view.ref,
    instance.verticalSort??'structure_tree',projectionModel,links);
  const baselineGeometry=projectWebSvgLayout({
    projection:layout,root:view.ref,members,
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
  const geometry=(layout==='hierarchy'||layout==='mindmap')
    &&topology!=='model'&&view.membership_edges?.length
    ?applySideGroupLayout(baselineGeometry,{
      root:view.ref,membershipEdges:view.membership_edges,
      positions:settings.positions??{},nodeModes:settings.nodeModes??{},
      childGroupPositions:settings.childGroupPositions??{},
      outputAnchors:settings.outputAnchors??{},
      childOrders:settings.childOrders??{},side:settings.side??'right',
    })
    :baselineGeometry;
  const visuals=new Map(view.refs.map(ref=>{
    const entity=navigation.byRef.get(ref)??view.virtual?.get(ref);
    const profile=layout==='flowchart'?flowVisualProfile(entity):null;
    return [ref,{
      type:entity?.entity_type_ref??null,
      flowProfile:profile,
      dynamicPortSettings:settings.dynamicPortSettings?.[ref]??null,
      flowReadiness:layout==='flowchart'&&profile
        ?flowReadiness(canonical,links,ref,runtimeValues,sourceId):null,
      properties:layout==='relational_schema'
        ?(entity?.properties??[]).slice(0,8).map(p=>({
          id:p.id,property_type_ref:p.property_type_ref,
          simulation_value:runtimeValues?.get(sourceId,ref,p.id)??{present:false},
        })):[],
      endpointProperties:(entity?.properties??[]).slice(0,6).map(p=>p.id),
      boundTime:layout==='timeline'?(settings.timeBindings?.[ref]??null):null,
    }];
  }));
  const overlays=instance.showLinks===false?[]:
    visibleCanonicalLinks(links,view.refs,null)
    .filter(link=>instance.hiddenLinkTypes?.[link.link_type_ref]!==true)
    .filter(link=>instance.eventsVisible!==false
      ||!EVENT_CAUSAL_LINK_TYPES.has(link.link_type_ref))
    .map(link=>({source_ref:link.from.entity_ref,
      target_ref:link.to.entity_ref,link_type_ref:link.link_type_ref}))
    .filter(edge=>geometry.nodes.has(edge.source_ref)&&geometry.nodes.has(edge.target_ref));
  return {id:instance.id,name:instance.name,layout,topology,root:view.ref,
    viewKey:key,
    // Only Entity.id values present in this canonical CW may participate in
    // ==. The derived StructureTree node refs are never treated as Entities.
    canonicalRefs:new Set(navigation.byRef.keys()),
    collapseEqual:instance.collapseEqual===true,
    showLinks:instance.showLinks!==false,
    hiddenLinkTypes:instance.hiddenLinkTypes??{},
    structureTreeVisible:instance.structureTreeVisible!==false,
    eventsVisible:instance.eventsVisible!==false,
    verticalSort:instance.verticalSort??'structure_tree',
    canvasOffset:Array.isArray(instance.canvasOffset)&&instance.canvasOffset.length===2
      ?instance.canvasOffset:[ordinal*800,0],
    geometry,overlays,view,visuals,
    labels:new Map(view.refs.map(ref=>[ref,
      navigation.byRef.get(ref)?.name??view.virtual?.get(ref)?.name??ref]))};
}

// Common spatial composition for all Projection instances of the SAME canonical CW.
// Uncollapsed positions are latent inputs. == uses the existing shared composer.
export function composeProjectionOverview(scenes,canonicalLinks){
  const inputs=Array.isArray(scenes)?scenes:[];
  const staged=[];
  const sourceByRenderId=new Map();
  const localEdges=[];
  for(const scene of inputs){
    const values=[...scene.geometry.nodes.values()];
    if(!values.length)continue;
    const minX=Math.min(...values.map(n=>n.x-n.w/2));
    const maxX=Math.max(...values.map(n=>n.x+n.w/2));
    const minY=Math.min(...values.map(n=>n.y-n.h/2));
    const maxY=Math.max(...values.map(n=>n.y+n.h/2));
    // Projection-local placement is independent of its current node bounds.
    // Recomputing an origin from minX/minY on every drag would shift every
    // other node whenever a layout extremum moves.
    const [shiftX,shiftY]=scene.canvasOffset??[0,0];
    const startX=minX+shiftX-38,startY=minY+shiftY-48;
    const nodes=values.map(node=>{
      const renderId=scene.id+'::'+node.ref;
      const position=[node.x+shiftX,node.y+shiftY,0];
      sourceByRenderId.set(renderId,{
        scene_id:scene.id,ref:node.ref,
        label:scene.labels.get(node.ref)??node.ref,
        width:node.w,height:node.h,position,
        is_canonical:scene.canonicalRefs?.has(node.ref)===true,
        visual:scene.visuals?.get(node.ref)??null,
        layout:scene.layout,
      });
      return {projection_id:renderId,render_id:renderId,
        canonical_ref:scene.canonicalRefs?.has(node.ref)===true?node.ref:null,
        position};
    });
    for(const edge of (scene.topology!=='structure_tree'
      ||scene.structureTreeVisible!==false) && scene.geometry.membershipEdges
      ?scene.geometry.edges:[]){
      localEdges.push({
        from:scene.id+'::'+edge.source_ref,
        to:scene.id+'::'+edge.target_ref,
        kind:'membership',key:scene.id+':'+edge.source_ref+'>'+edge.target_ref,
      });
    }
    staged.push({
      projection_instance_id:scene.id,
      projection_abstraction:{id:scene.id,display:{collapse_equal:scene.collapseEqual}},
      nodes,links:[],
      bounds:{x:startX,y:startY,width:Math.max(340,maxX-minX+76),
        height:Math.max(220,maxY-minY+96)},
      name:scene.name,topology:scene.topology,layout:scene.layout,
    });
  }
  const composed=ProjectionComposition.composeExactIdentityScenes(staged);
  const redirects=new Map();
  const positioned=new Map();
  for(const scene of composed){
    for(const [from,to] of scene.identity_redirects??[])redirects.set(from,to);
    for(const node of scene.nodes){
      if(node.render_endpoint_proxy)continue;
      if(!positioned.has(node.projection_id)){
        // A merged render node inherits the first participating representation
        // (label/geometry/visual); only its position is the derived centroid.
        const originalId=node.merged_projection_identity
          ?node.latent_projection_positions?.[0]?.projection_id
          :node.projection_id;
        const original=sourceByRenderId.get(originalId);
        positioned.set(node.projection_id,{
          ...node,
          label:original?.label??node.canonical_ref??node.projection_id,
          width:original?.width??210,
          height:original?.height??66,
          instances:node.projection_instance_ids??[scene.projection_instance_id],
          visual:original?.visual??null,
          layout:original?.layout??null,
        });
      }
    }
  }
  // Keep original canonical Link Property identity and exact owner-scoped endpoints.
  // The Entity-level overview only projects endpoint positions to their owning Entity.
  const reprs=new Map();
  for(const [renderId,data] of sourceByRenderId){
    if(!data.is_canonical)continue;
    if(!reprs.has(data.ref))reprs.set(data.ref,[]);
    reprs.get(data.ref).push({id:redirects.get(renderId)??renderId,
      instance:data.scene_id});
  }
  const rawEdges=[...localEdges.map(edge=>({
    ...edge,from:redirects.get(edge.from)??edge.from,
    to:redirects.get(edge.to)??edge.to,
  }))];
  for(const link of canonicalLinks??[]){
    if(link.status!=='resolved')continue;
    const from=reprs.get(link.from.entity_ref)??[];
    const to=reprs.get(link.to.entity_ref)??[];
    for(const a of from)for(const b of to){
      if(a.id===b.id)continue;
      // Source and target Projection visibility are independent. A cross-view
      // canonical Link is rendered only when BOTH participating instances allow
      // that link type. Its absence from either local view is not a validity test.
      const first=inputs.find(scene=>scene.id===a.instance);
      const second=inputs.find(scene=>scene.id===b.instance);
      const allowed=scene=>Boolean(scene?.showLinks)
        &&scene.hiddenLinkTypes?.[link.link_type_ref]!==true
        &&(scene.eventsVisible!==false
          ||!EVENT_CAUSAL_LINK_TYPES.has(link.link_type_ref));
      if(!allowed(first)||!allowed(second))continue;
      const isLocal=a.instance===b.instance;
      rawEdges.push({
        from:a.id,to:b.id,kind:'canonical',type:link.link_type_ref,
        cross:!isLocal,
        backing:{owner_entity_ref:link.owner_entity_ref,
          property_ref:link.property_ref,
          from:link.from,to:link.to},
      });
    }
  }
  // Entity-level aggregate: a directed pair + Link type has one visible edge
  // even when supported by many original canonical Link Property identities.
  const aggregated=new Map();
  for(const edge of rawEdges){
    if(!positioned.has(edge.from)||!positioned.has(edge.to)||edge.from===edge.to)continue;
    const key=edge.kind==='canonical'
      ?JSON.stringify([edge.from,edge.to,edge.type])
      :JSON.stringify(['membership',edge.from,edge.to,edge.key]);
    if(!aggregated.has(key))aggregated.set(key,{...edge,backingLinks:edge.backing?[edge.backing]:[]});
    else if(edge.backing)aggregated.get(key).backingLinks.push(edge.backing);
  }
  return {nodes:[...positioned.values()],
    edges:[...aggregated.values()],scenes:composed};
}

export function renderProjectionComposition(scenes,links,{
  activeId=null,onActivate=()=>{},onNodeSelect=()=>{},
  onNodeOpen=()=>{},onNodeContext=()=>{},onCanonicalLink=()=>{},
  onLayoutSettings=()=>{},onAnchorStart=()=>{},onAnchorEnd=()=>{},
  onPropertySelect=()=>{},onValueSelect=()=>{},
  onDecisionPortSettings=()=>{},canonicalDocument=null,
  selectedCrossRef=null,selectedRefs=new Set(),viewBox=null,drawing=null,
}={}){
  const composed=composeProjectionOverview(scenes,links);
  const root=document.createElement('div');root.className='cw2d-composition';
  const legend=document.createElement('div');legend.className='cw2d-composition-legend';
  legend.textContent='Same CW · '+scenes.length+' Projections · '+composed.nodes.length
    +' render nodes · '+composed.edges.filter(e=>e.cross).length+' cross-Projection links';
  root.append(legend);
  drawing??=svg('svg',{class:'cw2d-composition-svg',role:'img',
    'aria-label':'Shared canonical CW multi-Projection composition'});
  drawing.replaceChildren();
  drawing.setAttribute('class','cw2d-composition-svg');
  const maxX=Math.max(400,...composed.scenes.map(scene=>
    scene.bounds.x+scene.bounds.width+20));
  const maxY=Math.max(260,...composed.scenes.map(scene=>
    scene.bounds.y+scene.bounds.height+30));
  const minX=Math.min(-80,...composed.scenes.map(scene=>scene.bounds.x-60));
  const minY=Math.min(-80,...composed.scenes.map(scene=>scene.bounds.y-60));
  const fitted=[minX,minY,Math.max(600,maxX-minX),Math.max(350,maxY-minY)];
  drawing.setAttribute('viewBox',(viewBox??fitted).join(' '));
  drawing.dataset.fittedViewBox=fitted.join(' ');
  for(const scene of composed.scenes){
    const frame=svg('rect',{x:scene.bounds.x,y:scene.bounds.y,
      width:scene.bounds.width,height:scene.bounds.height,
      rx:8,class:'cw2d-composition-frame'+
        (scene.projection_instance_id===activeId?' active':'')});
    frame.dataset.projectionId=scene.projection_instance_id;
    drawing.append(frame);
    const name=svg('text',{x:scene.bounds.x+14,y:scene.bounds.y+23,
      class:'cw2d-composition-heading'});
    name.textContent=scene.name+' · '+scene.layout+' · '+scene.topology;
    drawing.append(name);
  }
  const defs=svg('defs');
  const marker=svg('marker',{id:'cw2d-composition-arrow',
    markerWidth:9,markerHeight:9,refX:7,refY:4.5,
    orient:'auto',markerUnits:'userSpaceOn'});
  marker.append(svg('path',{d:'M 0 0 L 8 4.5 L 0 9 Z',
    class:'cw2d-composition-arrow-shape'}));
  defs.append(marker);drawing.append(defs);
  const byId=new Map(composed.nodes.map(node=>[node.projection_id,node]));
  const decisionPorts=decisionPortLayout(composed,canonicalDocument);
  const borderPoint=(a,b)=>{
    const dx=b.position[0]-a.position[0],dy=b.position[1]-a.position[1];
    if(dx===0&&dy===0)return [a.position[0],a.position[1]];
    const tx=Math.abs(dx)>1e-9?(a.width/2)/Math.abs(dx):Infinity;
    const ty=Math.abs(dy)>1e-9?(a.height/2)/Math.abs(dy):Infinity;
    const t=Math.min(tx,ty);
    return [a.position[0]+dx*t,a.position[1]+dy*t];
  };
  for(const edge of composed.edges){
    const a=byId.get(edge.from),b=byId.get(edge.to);
    if(!a||!b)continue;
    const from=borderPoint(a,b),to=borderPoint(b,a);
    // The exact canonical Link may have its own dynamic Decision port.
    // Aggregated edges are not split into synthetic canonical relations.
    const exact=edge.kind==='canonical'&&edge.type==='flow'
      &&edge.backingLinks.length===1
      ?decisionPorts.byCanonicalLink.get(JSON.stringify([
        edge.backingLinks[0].owner_entity_ref,edge.backingLinks[0].property_ref,
        edge.from,edge.to])):null;
    const fromPort=exact?.output?.nodeId===edge.from?exact.output.point:from;
    const toPort=exact?.input?.nodeId===edge.to?exact.input.point:to;
    const line=svg('line',{x1:fromPort[0],y1:fromPort[1],
      x2:toPort[0],y2:toPort[1],
      ...(edge.kind==='canonical'
        ?{'marker-end':'url(#cw2d-composition-arrow)'}:{}),
      class:'cw2d-composition-edge '+(edge.kind==='membership'
        ?'membership':edge.cross?'cross':'canonical')});
    const tip=svg('title');
    tip.textContent=edge.backingLinks.length
      ?edge.backingLinks.map(link=>link.owner_entity_ref+'/'+link.property_ref).join('\n')
      :'Derived '+edge.kind+' topology · no canonical Link';
    line.append(tip);
    if(edge.kind==='canonical'&&edge.backingLinks.length){
      line.classList.add('selectable');
      line.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        onCanonicalLink(edge.backingLinks,event);
      });
    }
    drawing.append(line);
  }
  // Port sets are distinct per Decision. Incoming links are always centered
  // opposite their outgoing branch ports, independent of screen cardinality.
  for(const [nodeId,group] of decisionPorts.ports){
    const node=byId.get(nodeId);
    if(!node)continue;
    for(const port of [...group.input_ports,...group.output_ports]){
      const circle=svg('circle',{cx:port.point[0],cy:port.point[1],r:5.5,
        class:'cw2d-decision-port '+port.direction});
      circle.dataset.canonicalOwnerRef=port.link.owner_entity_ref;
      circle.dataset.canonicalPropertyRef=port.link.property_ref;
      circle.dataset.direction=port.direction;
      const title=svg('title');
      title.textContent=(port.direction==='output'
        ?(port.branchName??'Unnamed Decision branch'):'Incoming Flow')+
        ' · '+port.link.owner_entity_ref+'/'+port.link.property_ref;
      circle.append(title);
      if(port.direction==='output'&&port.branchName){
        const caption=svg('text',{
          x:port.point[0]+8,y:port.point[1]-10,
          class:'cw2d-decision-branch-label',
        });
        caption.textContent=port.branchName.length>20
          ?port.branchName.slice(0,19)+'…':port.branchName;
        drawing.append(caption);
      }
      circle.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        onCanonicalLink([{
          owner_entity_ref:port.link.owner_entity_ref,
          property_ref:port.link.property_ref,
          from:port.link.from,to:port.link.to,
        }],event);
      });
      drawing.append(circle);
    }
    // Fixed and automatic orientation are independent presentation settings.
    const origin=svg('circle',{
      cx:node.position[0],cy:node.position[1]-node.height/2-13,r:5,
      class:'cw2d-decision-orientation',
    });
    const t=svg('title');
    t.textContent='Decision ports · '+group.orientation_mode+
      ' · double-click orientation settings';
    origin.append(t);
    origin.addEventListener('dblclick',event=>{
      event.preventDefault();event.stopPropagation();
      const id=node.instances.includes(activeId)?activeId:node.instances[0];
      onDecisionPortSettings(node.canonical_ref,id,event);
    });
    drawing.append(origin);
  }
  for(const node of composed.nodes){
    const group=svg('g',{transform:'translate('+
      node.position[0]+' '+node.position[1]+')',
      class:'cw2d-composition-node'+
        (node.merged_projection_identity?' equal':'')+
        (node.canonical_ref&&node.canonical_ref===selectedCrossRef?' link-source':'')+
        (node.canonical_ref&&selectedRefs.has(node.canonical_ref)?' selected':'')});
    if(node.canonical_ref)group.dataset.canonicalRef=node.canonical_ref;
    group.dataset.projectionInstances=node.instances.join(',');
    if(node.merged_projection_identity)group.dataset.merged='true';
    const visual=node.visual;
    const profile=visual?.flowProfile;
    const shape=profile?.kind==='decision'
      ?svg('path',{d:'M 0 '+(-node.height/2)+' L '+(node.width/2)+' 0 L 0 '+
        (node.height/2)+' L '+(-node.width/2)+' 0 Z'})
      :svg('rect',{x:-node.width/2,y:-node.height/2,
        width:node.width,height:node.height,
        rx:profile?.kind==='terminal'?node.height/2:7});
    if(profile?.kind==='state')shape.classList.add('state');
    group.append(shape);
    if(visual?.flowReadiness){
      const readiness=visual.flowReadiness;
      const marker=svg('circle',{
        cx:node.width/2-11,cy:-node.height/2+11,r:4.5,
        class:'cw2d-flow-readiness '+readiness.status,
        role:'img','aria-label':'Flow readiness: '+readiness.status,
      });
      const tip=svg('title');
      tip.textContent=readiness.diagnostics.length
        ?readiness.diagnostics.join('; '):'Flow execution readiness resolved';
      marker.append(tip);group.append(marker);
    }
    const label=node.label??node.canonical_ref??node.projection_id;
    if(visual?.type){
      const typeText=svg('text',{x:0,y:visual.properties.length
        ?-node.height/2+14:-14,'text-anchor':'middle',
        class:'cw2d-composition-type'});
      typeText.textContent=profile?.role??visual.type;
      group.append(typeText);
    }
    const text=svg('text',{x:0,
      y:visual?.properties.length?-node.height/2+34:10,
      'text-anchor':'middle'});
    text.textContent=label.length>24?label.slice(0,23)+'…':label;
    group.append(text);
    for(const [index,property] of (visual?.properties??[]).entries()){
      const rowY=-node.height/2+56+index*17;
      const row=svg('text',{x:-node.width/2+10,y:rowY,
        class:'cw2d-composition-property'});
      row.textContent=property.id.length>13?property.id.slice(0,12)+'…':property.id;
      group.append(row);
      if(node.canonical_ref){
        const hit=svg('rect',{
          x:-node.width/2+7,y:rowY-14,width:node.width-14,height:17,
          class:'cw2d-composition-schema-row-hit',
        });
        hit.dataset.canonicalRef=node.canonical_ref;
        hit.dataset.propertyRef=property.id;
        hit.dataset.targetKind='schema_property';
        const propertyTip=svg('title');
        propertyTip.textContent=node.canonical_ref+'/'+property.id+
          ' · exact canonical Property';
        hit.append(propertyTip);
        hit.addEventListener('pointerdown',event=>event.stopPropagation());
        hit.addEventListener('click',event=>{
          event.preventDefault();event.stopPropagation();
          const instance=node.instances.includes(activeId)?activeId:node.instances[0];
          onPropertySelect(node.canonical_ref,property.id,instance,event);
        });
        group.append(hit);
        const value=property.simulation_value;
        const text=value?.present?JSON.stringify(value.value):'VALUE';
        const label=svg('text',{
          x:node.width/2-10,y:rowY,'text-anchor':'end',
          class:'cw2d-composition-schema-value-label',
        });
        label.textContent=text.length>11?text.slice(0,10)+'…':text;
        group.append(label);
        const valueHit=svg('rect',{
          x:node.width/2-80,y:rowY-14,width:73,height:17,
          class:'cw2d-composition-schema-value-hit',
        });
        valueHit.dataset.canonicalRef=node.canonical_ref;
        valueHit.dataset.propertyRef=property.id;
        valueHit.dataset.targetKind='state_value';
        const valueTip=svg('title');
        valueTip.textContent=node.canonical_ref+'/'+property.id+
          ' · noncanonical simulation VALUE / StateBind target';
        valueHit.append(valueTip);
        valueHit.addEventListener('pointerdown',event=>event.stopPropagation());
        valueHit.addEventListener('click',event=>{
          event.preventDefault();event.stopPropagation();
          const instance=node.instances.includes(activeId)?activeId:node.instances[0];
          onValueSelect(node.canonical_ref,property.id,instance,event);
        });
        group.append(valueHit);
      }
    }
    if(node.layout==='timeline'){
      const time=svg('text',{x:0,y:-node.height/2-11,
        'text-anchor':'middle',class:'cw2d-composition-time'});
      time.textContent=visual?.boundTime??'Unbound';
      group.append(time);
    }
    const tip=svg('title');
    tip.textContent=(node.canonical_ref??node.projection_id)+
      (node.merged_projection_identity?'\n== exact identity · '+node.instances.join(', '):'');
    group.append(tip);
    // Exact canonical Entity and owner-scoped Property endpoint handles.
    // They are presentation primitives; Link creation remains a CW mutation.
    if(node.canonical_ref){
      const instance=node.instances.includes(activeId)?activeId:node.instances[0];
      const createAnchor=(x,y,endpoint,kind,side=null)=>{
        const anchor=svg('circle',{cx:x,cy:y,r:kind==='prop'?4:6,
          class:'cw2d-anchor cw2d-composition-anchor'+
            (kind==='prop'?' cw2d-prop-anchor':'')});
        anchor.dataset.canonicalRef=node.canonical_ref;
        anchor.dataset.anchorType=kind;
        if(side)anchor.dataset.anchorSide=side;
        if(endpoint.property_ref)anchor.dataset.propertyRef=endpoint.property_ref;
        const hint=svg('title');hint.textContent=endpoint.property_ref
          ?endpoint.entity_ref+'/'+endpoint.property_ref:endpoint.entity_ref;
        anchor.append(hint);
        anchor.addEventListener('pointerdown',event=>{
          event.preventDefault();event.stopPropagation();
          onAnchorStart(endpoint,instance,event);
        });
        anchor.addEventListener('pointerup',event=>{
          event.preventDefault();event.stopPropagation();
          onAnchorEnd(endpoint,instance,event);
        });
        anchor.addEventListener('click',event=>{
          event.preventDefault();event.stopPropagation();
        });
        group.append(anchor);
      };
      for(const [side,x,y] of [
        ['left',-node.width/2,0],['right',node.width/2,0],
        ['top',0,-node.height/2],['bottom',0,node.height/2]]){
        createAnchor(x,y,{type:'main',entity_ref:node.canonical_ref},'main',side);
      }
      const properties=visual?.endpointProperties??[];
      properties.forEach((propertyRef,index)=>{
        const y=((index+1)/(properties.length+1)-.5)*node.height;
        createAnchor(node.width/2,y,
          {type:'prop',entity_ref:node.canonical_ref,property_ref:propertyRef},
          'prop');
      });
    }
    group.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      const instance=node.instances.includes(activeId)?activeId:node.instances[0];
      if(node.canonical_ref)onNodeSelect(node.canonical_ref,instance,event);
      else onActivate(instance);
    });
    // The original node-open and context operations were still bound to an
    // unmounted SVG. Route them through this one visible composition canvas.
    group.addEventListener('dblclick',event=>{
      event.preventDefault();event.stopPropagation();
      const instance=node.instances.includes(activeId)?activeId:node.instances[0];
      if(node.canonical_ref)onNodeOpen(node.canonical_ref,instance,event);
      else onActivate(instance);
    });
    group.addEventListener('contextmenu',event=>{
      event.preventDefault();event.stopPropagation();
      const instance=node.instances.includes(activeId)?activeId:node.instances[0];
      if(node.canonical_ref)onNodeContext(node.canonical_ref,instance,event);
      else onActivate(instance);
    });
    drawing.append(group);
  }
  // Layout controls belong to the same mounted SVG as their nodes. Their
  // coordinates are derived from each Projection's own latent geometry.
  for(const scene of scenes){
    const offset=scene.canvasOffset??[0,0];
    const positions=scene.geometry.handles?.length
      ?scene.geometry.handles
      :scene.geometry.junction
        ?[{x:scene.geometry.junction[0],y:scene.geometry.junction[1],
          side:scene.geometry.side??'right'}]:[];
    for(const handle of positions){
      const group=svg('g',{class:'cw2d-layout-handle cw2d-composition-layout-handle',
        transform:'translate('+(handle.x+offset[0])+' '+(handle.y+offset[1])+')'});
      group.dataset.projectionId=scene.id;
      group.dataset.layoutParent=handle.parent_ref??scene.root;
      group.dataset.layoutSide=handle.side??'right';
      group.append(
        svg('circle',{r:18,class:'cw2d-layout-hit'}),
        svg('circle',{r:9,class:'cw2d-layout-ring'}),
        svg('circle',{r:3,class:'cw2d-layout-dot'}));
      group.addEventListener('dblclick',event=>{
        event.preventDefault();event.stopPropagation();
        onLayoutSettings(scene.id,event,handle.parent_ref??scene.root,
          handle.side??'right');
      });
      drawing.append(group);
    }
  }
  root.append(drawing);
  return root;
}
