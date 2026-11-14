// Read-only screen picking for already projected CW geometry.
// Inputs are renderer-derived boxes/segments with exact canonical identities.
// Picking never materializes an Entity, Property, Link or semantic inference.
const finite3=value=>Array.isArray(value)&&value.length===3
  &&value.every(Number.isFinite);

function boxBounds(center,half,project){
  if(!finite3(center)||!finite3(half))return null;
  const corners=[];
  for(const dx of [-1,1])for(const dy of [-1,1])for(const dz of [-1,1]){
    const point=project([center[0]+dx*half[0],
      center[1]+dy*half[1],center[2]+dz*half[2]]);
    if(!point||point.length<3||!point.slice(0,3).every(Number.isFinite))
      return null;
    corners.push(point);
  }
  return {
    left:Math.min(...corners.map(p=>p[0])),
    right:Math.max(...corners.map(p=>p[0])),
    top:Math.min(...corners.map(p=>p[1])),
    bottom:Math.max(...corners.map(p=>p[1])),
    depth:Math.min(...corners.map(p=>p[2])),
  };
}
function distanceToSegment(point,start,end){
  const vx=end[0]-start[0],vy=end[1]-start[1];
  const denom=vx*vx+vy*vy;
  if(denom<1e-8)return Infinity;
  const t=Math.max(0,Math.min(1,
    ((point.x-start[0])*vx+(point.y-start[1])*vy)/denom));
  return Math.hypot(point.x-(start[0]+t*vx),point.y-(start[1]+t*vy));
}
function canonicalTarget(item){
  return {
    kind:item.kind,source_id:item.source_id,
    entity_ref:item.entity_ref,
    ...(item.property_ref?{property_ref:item.property_ref}:{}),
    projection_instance_id:item.projection_instance_id??null,
  };
}
// A property is always preferred over its owning Entity, whose box can
// overlap in perspective. An Entity surface takes priority over a line.
// Multiple visible instances are distinguished by depth, not guessed identity.
export function hitTestSpatialTargets({boxes=[],segments=[]},point,project,{
  tolerance=2,linkTolerance=8,
}={}){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)
    ||typeof project!=='function')return null;
  for(const kind of ['property','entity']){
    const candidates=[];
    for(const item of boxes){
      if(item.kind!==kind||typeof item.entity_ref!=='string'
        ||!item.entity_ref||typeof item.source_id!=='string'
        ||(kind==='property'&&(!item.property_ref
          ||typeof item.property_ref!=='string')))continue;
      const bounds=boxBounds(item.center,item.half,project);
      if(!bounds||point.x<bounds.left-tolerance
        ||point.x>bounds.right+tolerance
        ||point.y<bounds.top-tolerance
        ||point.y>bounds.bottom+tolerance)continue;
      candidates.push({item,depth:bounds.depth,
        area:(bounds.right-bounds.left)*(bounds.bottom-bounds.top)});
    }
    candidates.sort((a,b)=>a.depth-b.depth||a.area-b.area);
    if(candidates.length)return canonicalTarget(candidates[0].item);
  }
  const links=[];
  for(const item of segments){
    if(item.kind!=='link'||typeof item.entity_ref!=='string'
      ||!item.entity_ref||typeof item.property_ref!=='string'
      ||!item.property_ref||typeof item.source_id!=='string'
      ||!finite3(item.start)||!finite3(item.end))continue;
    const start=project(item.start),end=project(item.end);
    if(!start||!end||!start.slice(0,3).every(Number.isFinite)
      ||!end.slice(0,3).every(Number.isFinite))continue;
    const distance=distanceToSegment(point,start,end);
    if(distance<=linkTolerance)
      links.push({item,distance,depth:Math.min(start[2],end[2])});
  }
  links.sort((a,b)=>a.distance-b.distance||a.depth-b.depth);
  return links.length?canonicalTarget(links[0].item):null;
}
export function canvasPoint(clientX,clientY,canvas){
  const rect=canvas?.getBoundingClientRect?.();
  if(!rect||!(rect.width>0&&rect.height>0)
    ||!(canvas.width>0&&canvas.height>0))return null;
  const x=(clientX-rect.left)*canvas.width/rect.width;
  const y=(clientY-rect.top)*canvas.height/rect.height;
  if(!Number.isFinite(x)||!Number.isFinite(y)
    ||x<0||y<0||x>canvas.width||y>canvas.height)return null;
  return {x,y,cssScale:canvas.width/rect.width};
}
