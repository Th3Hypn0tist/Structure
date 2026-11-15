// Structure camera navigation math. Pure presentation operations: no CW reads
// or writes. Fit must account for viewport FOV/aspect and render clip planes.
const finiteVec3=value=>Array.isArray(value)&&value.length===3
  &&value.every(Number.isFinite);
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross=(a,b)=>[
  a[1]*b[2]-a[2]*b[1],
  a[2]*b[0]-a[0]*b[2],
  a[0]*b[1]-a[1]*b[0],
];
const normalize=value=>{
  const length=Math.hypot(...value);
  return length>1e-9?value.map(x=>x/length):null;
};

// The same clockwise wheel event must behave similarly with a small or very
// large model. Event delta magnitude matters: sign-only zoom is ~1.5% per
// wheel tick with the existing 0.015 Workspace default.
export function wheelZoomDistance(distance,deltaY,deltaMode,speed,viewportHeight=600){
  if(!Number.isFinite(distance)||distance<=0
    ||!Number.isFinite(deltaY)||!Number.isFinite(speed)||speed<0)
    throw Error('Invalid wheel zoom input');
  const cssPixels=deltaY*(deltaMode===1?40
    :deltaMode===2?Math.max(100,viewportHeight):1);
  const exponent=Math.max(-.6,Math.min(.6,cssPixels*speed*.12));
  return Math.max(.25,distance*Math.exp(exponent));
}

// Compute a FOV-aware fit for an AABB of visible projected CW nodes. Every
// corner must remain in front of the near plane, inside both FOV axes and
// inside the far plane. Preserve the operator's current orbit direction.
export function fitCameraToNodes(nodes,{
  position,reference,fov,aspect,nearClip,farClip,padding=1.2,
}={}){
  if(!Array.isArray(nodes)||!nodes.length)return null;
  if(!finiteVec3(position)||!finiteVec3(reference)
    ||!Number.isFinite(fov)||fov<=1||fov>=175
    ||!Number.isFinite(aspect)||aspect<=0
    ||!Number.isFinite(nearClip)||nearClip<=0
    ||!Number.isFinite(farClip)||farClip<=nearClip
    ||!Number.isFinite(padding)||padding<1)
    throw Error('Invalid camera framing parameters');
  const minimum=[Infinity,Infinity,Infinity];
  const maximum=[-Infinity,-Infinity,-Infinity];
  for(const node of nodes){
    if(!finiteVec3(node?.position)||!finiteVec3(node?.half_size)
      ||node.half_size.some(x=>x<0))
      throw Error('Projected node has invalid world-space bounds');
    for(let i=0;i<3;i++){
      minimum[i]=Math.min(minimum[i],node.position[i]-node.half_size[i]);
      maximum[i]=Math.max(maximum[i],node.position[i]+node.half_size[i]);
    }
  }
  const center=minimum.map((value,i)=>(value+maximum[i])/2);
  const back=normalize(position.map((value,i)=>value-reference[i]))
    ??[0,0,1];
  const right=normalize(cross([0,1,0],back))??[1,0,0];
  const up=normalize(cross(back,right))??[0,1,0];
  const tanVertical=Math.tan(fov*Math.PI/360);
  const tanHorizontal=tanVertical*aspect;
  let distance=Math.max(4,nearClip*5);
  let maxDepth=-Infinity,minDepth=Infinity;
  for(const x of [minimum[0],maximum[0]])
    for(const y of [minimum[1],maximum[1]])
      for(const z of [minimum[2],maximum[2]]){
        const v=[x-center[0],y-center[1],z-center[2]];
        const depth=dot(v,back);
        maxDepth=Math.max(maxDepth,depth);
        minDepth=Math.min(minDepth,depth);
        distance=Math.max(distance,
          depth+padding*Math.abs(dot(v,right))/tanHorizontal,
          depth+padding*Math.abs(dot(v,up))/tanVertical,
          depth+nearClip*5);
      }
  // A fitted scene with a span > ~500 previously vanished because the
  // old camera went past the fixed far_clip=1000. Expand the *view*
  // clipping range to contain the entire new camera distance.
  const nearest=distance-maxDepth;
  const farthest=distance-minDepth;
  const fittedNear=Math.max(nearClip,Math.min(nearest*.4,distance/3000));
  const fittedFar=Math.max(farClip,farthest*1.2,nearClip*20);
  if(!Number.isFinite(distance)||!Number.isFinite(fittedFar)
    ||!(fittedFar>fittedNear))
    throw Error('Projected scene cannot be framed with finite camera bounds');
  const nextPosition=center.map((value,i)=>value+back[i]*distance);
  return {
    position:nextPosition,reference:center,
    nearClip:fittedNear,farClip:fittedFar,distance,
    bounds:{minimum,maximum},nearest,farthest,
  };
}
