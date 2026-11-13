// Structure-only viewport-space correspondence. Rendering geometry, not CW.
// Inputs are exact source-scoped canonical Entity refs from each renderer.
// All points use stage-local CSS pixels; no mapping writes CW or implies Links.
function validPoint(p){
  return p&&typeof p.x==='number'&&Number.isFinite(p.x)
    &&typeof p.y==='number'&&Number.isFinite(p.y);
}
function distanceSquared(a,b){
  return (a.x-b.x)**2+(a.y-b.y)**2;
}
export function exactSpatialCorrespondence(twoD,threeD,{maximum=48}={}){
  if(!Array.isArray(twoD)||!Array.isArray(threeD))
    throw Error('Structure correspondence expects renderer anchor arrays');
  const svg=new Map();
  for(const anchor of twoD){
    if(typeof anchor?.entity_ref!=='string'||!validPoint(anchor))continue;
    if(!svg.has(anchor.entity_ref))svg.set(anchor.entity_ref,[]);
    svg.get(anchor.entity_ref).push(anchor);
  }
  const paired=[];
  const claimed=new Set();
  for(const anchor of threeD){
    if(typeof anchor?.entity_ref!=='string'||!validPoint(anchor))continue;
    const choices=svg.get(anchor.entity_ref)??[];
    let closest=null,score=Infinity;
    for(const candidate of choices){
      const value=distanceSquared(anchor,candidate);
      if(value<score){closest=candidate;score=value;}
    }
    if(!closest)continue;
    const key=JSON.stringify([anchor.entity_ref,
      closest.projection_instance_id??null,
      anchor.projection_instance_id??null]);
    if(claimed.has(key))continue;
    claimed.add(key);
    paired.push({
      entity_ref:anchor.entity_ref,
      websvg:{x:closest.x,y:closest.y,
        projection_instance_id:closest.projection_instance_id??null},
      s3d:{x:anchor.x,y:anchor.y,
        projection_instance_id:anchor.projection_instance_id??null},
    });
    if(paired.length>=maximum)break;
  }
  return paired;
}
export function stageLocalPoint(clientX,clientY,stageBounds){
  if(!Number.isFinite(clientX)||!Number.isFinite(clientY)
    ||!stageBounds)throw Error('Invalid stage-local point');
  return {x:clientX-stageBounds.left,y:clientY-stageBounds.top};
}
export function normalizedViewportPoint(x,y,viewport,stageBounds){
  if(![x,y].every(Number.isFinite)||!viewport)
    throw Error('Invalid normalized viewport point');
  if(x<0||x>1||y<0||y>1)return null;
  return stageLocalPoint(viewport.left+x*viewport.width,
    viewport.top+y*viewport.height,stageBounds);
}
