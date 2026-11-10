// WebSVG generic viewport framing: view-only layout geometry.
export function fitViewToNodes(nodes,{width=2200,height=1520,padding=0.14,
  minZoom=0.12,maxZoom=4}={}) {
  const list=[...nodes.values()];
  if(!list.length) return {x:0,y:0,zoom:1};
  if(![width,height,padding,minZoom,maxZoom].every(Number.isFinite)
    ||width<=0||height<=0||padding<0||padding>=0.5||minZoom<=0
    ||maxZoom<minZoom)throw new Error('Invalid WebSVG viewport bounds');
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const node of list){
    if(![node.x,node.y,node.w,node.h].every(Number.isFinite)
      ||node.w<=0||node.h<=0)throw new Error('Invalid WebSVG node geometry');
    minX=Math.min(minX,node.x-node.w/2);
    maxX=Math.max(maxX,node.x+node.w/2);
    minY=Math.min(minY,node.y-node.h/2);
    maxY=Math.max(maxY,node.y+node.h/2);
  }
  const desiredW=width*(1-2*padding),desiredH=height*(1-2*padding);
  const zoom=Math.min(maxZoom,Math.max(minZoom,Math.min(
    desiredW/Math.max(1,maxX-minX),desiredH/Math.max(1,maxY-minY))));
  return {
    x:-(minX+maxX)/2*zoom,
    y:-(minY+maxY)/2*zoom,
    zoom,
  };
}

// Cursor-anchored multiplicative zoom in WebSVG viewBox space.
// World coordinates are sampled before the view transform is changed.
export function wheelZoomAtCursor(view,delta,speed,cursor,world,
  {minZoom=0.12,maxZoom=4}={}){
  if(!Number.isFinite(delta)||!Number.isFinite(speed)||speed<=0
    ||!Number.isFinite(view?.zoom)||view.zoom<=0
    ||![...cursor,...world].every(Number.isFinite))
    throw Error('Invalid WebSVG wheel zoom');
  const zoom=Math.max(minZoom,Math.min(maxZoom,
    view.zoom*Math.exp(-Math.max(-12,Math.min(12,delta))*speed)));
  return {...view,x:cursor[0]-world[0]*zoom,y:cursor[1]-world[1]*zoom,zoom};
}
