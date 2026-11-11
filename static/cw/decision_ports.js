// Canonical Flow Link identities drive presentation-only Decision ports.
// This module NEVER writes canonical CW or derives branch semantics from angles.
const keyOf=(owner,property,from,to)=>JSON.stringify([owner,property,from,to]);
const normalize=angle=>((angle%360)+360)%360;
const radians=degrees=>degrees*Math.PI/180;
const centerOf=(source,targets)=>{
  const dx=targets.reduce((sum,target)=>sum+target.position[0]-source.position[0],0);
  const dy=targets.reduce((sum,target)=>sum+target.position[1]-source.position[1],0);
  if(Math.hypot(dx,dy)<1e-6)return 0;
  return normalize(Math.atan2(dy,dx)*180/Math.PI);
};
const fan=(count,center)=>count<2?[normalize(center)]:
  Array.from({length:count},(_,index)=>{
    const span=Math.min(120,(count-1)*22);
    return normalize(center-span/2+(span*index/(count-1)));
  });
const perimeter=(node,deg)=>{
  const x=Math.cos(radians(deg)),y=Math.sin(radians(deg));
  const halfW=node.width/2,halfH=node.height/2;
  // Decision nodes are diamonds, not rectangles.
  const scale=1/(Math.abs(x)/halfW+Math.abs(y)/halfH);
  return [node.position[0]+x*scale,node.position[1]+y*scale];
};

export function decisionPortLayout(composition,canonical){
  const nodes=new Map(composition.nodes.map(node=>[node.projection_id,node]));
  const entities=new Map((canonical?.entities??[]).map(e=>[e.id,e]));
  const byNode=new Map();
  const byCanonicalLink=new Map();
  for(const node of composition.nodes){
    if(node.visual?.flowProfile?.role!=='decision')continue;
    byNode.set(node.projection_id,{node,inputs:[],outputs:[]});
  }
  for(const edge of composition.edges){
    if(edge.kind!=='canonical'||edge.type!=='flow')continue;
    for(const link of edge.backingLinks){
      const id=keyOf(link.owner_entity_ref,link.property_ref,edge.from,edge.to);
      const owner=entities.get(link.owner_entity_ref);
      const canonicalLink=owner?.properties?.find(p=>p.id===link.property_ref);
      const declaredName=canonicalLink?.value?.properties?.branch_name;
      const displayName=typeof declaredName==='string'&&declaredName.trim()
        ?declaredName.trim():null;
      const record={id,link,sourceId:edge.from,targetId:edge.to,
        branchName:displayName};
      if(byNode.has(edge.from))byNode.get(edge.from).outputs.push(record);
      if(byNode.has(edge.to))byNode.get(edge.to).inputs.push(record);
    }
  }
  const ports=new Map();
  for(const [nodeId,info] of byNode){
    const {node,inputs,outputs}=info;
    const compare=(a,b)=>a.id.localeCompare(b.id);
    inputs.sort(compare);outputs.sort(compare);
    const targets=outputs.map(item=>nodes.get(item.targetId)).filter(Boolean);
    const preference=node.visual?.dynamicPortSettings??{};
    const mode=preference.orientation_mode==='fixed'?'fixed':'automatic';
    const fixed=Number(preference.angle_deg);
    const outputCenter=mode==='fixed'&&Number.isFinite(fixed)
      ?normalize(fixed):centerOf(node,targets);
    const inputCenter=normalize(outputCenter+180);
    const inbound=fan(inputs.length,inputCenter);
    const outbound=fan(outputs.length,outputCenter);
    const add=(items,angles,direction)=>{
      items.forEach((item,index)=>{
        const point=perimeter(node,angles[index]);
        const value={...item,nodeId,direction,angle_deg:angles[index],point};
        if(!byCanonicalLink.has(item.id))byCanonicalLink.set(item.id,{});
        byCanonicalLink.get(item.id)[direction]=value;
      });
    };
    add(inputs,inbound,'input');add(outputs,outbound,'output');
    ports.set(nodeId,{orientation_mode:mode,output_center_deg:outputCenter,
      input_center_deg:inputCenter,
      input_ports:inputs.map(item=>byCanonicalLink.get(item.id).input),
      output_ports:outputs.map(item=>byCanonicalLink.get(item.id).output)});
  }
  return {ports,byCanonicalLink};
}
