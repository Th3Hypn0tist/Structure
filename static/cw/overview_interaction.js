// Structure-specific interaction adapter over the existing read-only CW projection
// composer. One CW model, many instance-local positions; no semantic writes.
const CAMERA_KEY='structure.cw2d.overview_camera.v1';
const point=(event,matrix)=>{
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix);
  return [p.x,p.y];
};
const bounded=box=>Array.isArray(box)&&box.length===4
  &&box.every(Number.isFinite)&&box[2]>0&&box[3]>0;
export class ProjectionOverviewInteraction {
  constructor(editor){
    this.editor=editor;
    this.camera=new Map();
    try{
      const data=JSON.parse(localStorage.getItem(CAMERA_KEY)||'[]');
      if(Array.isArray(data))for(const [key,box] of data)
        if(typeof key==='string'&&bounded(box))this.camera.set(key,box);
    }catch{}
    this.drag=null;
    this.suppressClickUntil=0;
    editor.overview.addEventListener('pointerdown',event=>this.begin(event),{signal:editor.lifecycle.signal});
    // A drag must never synthesize a subsequent canonical Link/source click.
    editor.overview.addEventListener('click',event=>{
      if(performance.now()<this.suppressClickUntil){
        event.preventDefault();
        event.stopImmediatePropagation();
        this.suppressClickUntil=0;
      }
    },{capture:true,signal:editor.lifecycle.signal});
    window.addEventListener('pointermove',event=>this.move(event),{signal:editor.lifecycle.signal});
    window.addEventListener('pointerup',event=>this.end(event,false),{signal:editor.lifecycle.signal});
    window.addEventListener('pointercancel',event=>this.end(event,true),{signal:editor.lifecycle.signal});
    editor.overview.addEventListener('wheel',event=>this.wheel(event),
      {passive:false,signal:editor.lifecycle.signal});
  }
  cancel(){
    if(!this.drag)return;
    const drag=this.drag;
    this.end({pointerId:drag.pointerId},true);
  }
  viewBox(){
    return this.camera.get(this.editor.source?.id)??null;
  }
  svg(){return this.editor.overview.querySelector('.cw2d-composition-svg');}
  ensureViewBox(){
    if(!this.editor.source||this.viewBox())return;
    const svg=this.svg();
    if(!svg)return;
    const box=svg.viewBox.baseVal;
    this.camera.set(this.editor.source.id,[box.x,box.y,box.width,box.height]);
  }
  persistCamera(){
    try{localStorage.setItem(CAMERA_KEY,JSON.stringify([...this.camera]));}
    catch(error){this.editor.report(error,'overview_camera_persist');}
  }
  fit(){
    if(!this.editor.source)return;
    this.camera.delete(this.editor.source.id);
    this.editor.renderProjectionOverview();
    this.persistCamera();
  }
  center(){
    if(!this.editor.source)return;
    const svg=this.svg();
    if(!svg)return;
    this.ensureViewBox();
    const box=this.viewBox();
    const fitted=svg.dataset.fittedViewBox?.split(' ').map(Number);
    if(!box||!fitted||fitted.length!==4||!bounded(fitted))return;
    const centerX=fitted[0]+fitted[2]/2;
    const centerY=fitted[1]+fitted[3]/2;
    const next=[centerX-box[2]/2,centerY-box[3]/2,box[2],box[3]];
    this.camera.set(this.editor.source.id,next);
    svg.setAttribute('viewBox',next.join(' '));
    this.persistCamera();
  }
  begin(event){
    if(this.drag||event.button!==0||!this.editor.source)return;
    const svg=this.svg();if(!svg)return;
    const node=event.target.closest?.('.cw2d-composition-node');
    const frame=event.target.closest?.('.cw2d-composition-frame');
    const handle=event.target.closest?.('.cw2d-composition-layout-handle');
    // Child endpoint handles and inspector controls own their gestures.
    // Starting a node drag here would race Link creation and erase the
    // clicked DOM target before its click/pointerup action can complete.
    if(event.target.closest?.(
      '.cw2d-composition-anchor,.cw2d-composition-schema-row-hit,'+
      '.cw2d-composition-schema-value-hit,.cw2d-decision-port,'+
      '.cw2d-decision-orientation'
    ))return;
    if((node?.dataset.merged==='true')||event.shiftKey||event.ctrlKey)return;
    const instanceId=handle?.dataset.projectionId??frame?.dataset.projectionId
      ??node?.dataset.projectionInstances?.split(',')[0]??null;
    const kind=handle?'handle':node?.dataset.canonicalRef?'node':frame?'frame'
      :event.target===svg?'pan':null;
    if(!kind)return;
    if(kind==='node'&&!this.editor.navigation?.byRef.has(node.dataset.canonicalRef))return;
    const matrix=svg.getScreenCTM();if(!matrix)return;
    this.ensureViewBox();
    const source=this.editor.source.id;
    const instance=this.editor.projections.list(source).find(item=>item.id===instanceId);
    const scene=this.editor.overviewScenes?.find(item=>item.id===instanceId);
    const ref=node?.dataset.canonicalRef;
    const handleParent=handle?.dataset.layoutParent??null;
    const handleSide=handle?.dataset.layoutSide??null;
    const geometry=scene?.geometry.nodes.get(ref);
    if(kind==='node'&&(!geometry||!scene?.viewKey))return;
    // Inactive Projection instances may never have been opened in the main
    // editor. Initialize their presentation state without changing CW.
    if((kind==='node'||kind==='handle')&&scene.viewKey
      &&!this.editor.views.has(scene.viewKey)){
      this.editor.views.set(scene.viewKey,{
        positions:{},nodeModes:{},offset:[0,0],side:'right',
        layoutMode:null,arrayWidth:4,connectorType:'curved',generations:1,
      });
    }
    const view=scene?.viewKey?this.editor.views.get(scene.viewKey):null;
    const childGroupPosition=handleParent&&handleSide
      ?view?.childGroupPositions?.[handleParent]?.[handleSide]??[0,0]:null;
    this.drag={
      kind,pointerId:event.pointerId,source,instanceId,ref,
      initial:point(event,matrix.inverse()),matrix:matrix.inverse(),
      box:[...this.viewBox()],
      offset:[...(instance?.canvasOffset??[0,0])],
      key:scene?.viewKey,position:geometry?[
        geometry.x-(scene.geometry.groupShifts?.get(ref)?.[0]??0),
        geometry.y-(scene.geometry.groupShifts?.get(ref)?.[1]??0)]:null,
      oldPosition:view?.positions?.[ref]?[...view.positions[ref]]:null,
      oldMode:view?.nodeModes?.[ref],
      layoutOffset:[...(view?.offset??[0,0])],
      handleParent,handleSide,
      childGroupPosition:childGroupPosition?[...childGroupPosition]:null,
      moved:false,
    };
    if(kind!=='pan')event.preventDefault();
  }
  move(event){
    const g=this.drag;
    if(!g||event.pointerId!==g.pointerId||g.source!==this.editor.source?.id)return;
    const here=point(event,g.matrix);
    const panFactor=this.editor.mousePreferences.panSensitivity;
    const nodeFactor=this.editor.mousePreferences.nodeDragSensitivity;
    const dx=(here[0]-g.initial[0])*(g.kind==='node'?nodeFactor:panFactor);
    const dy=(here[1]-g.initial[1])*(g.kind==='node'?nodeFactor:panFactor);
    if(!g.moved&&Math.hypot(dx,dy)<4)return;
    g.moved=true;
    if(g.kind==='pan'){
      const box=[g.box[0]-dx,g.box[1]-dy,g.box[2],g.box[3]];
      this.camera.set(g.source,box);
      this.svg()?.setAttribute('viewBox',box.join(' '));
      return;
    }
    if(g.kind==='frame'){
      const raw=this.editor.projections.sources[g.source]?.instances
        .find(row=>row.id===g.instanceId);
      if(!raw)return;
      raw.canvasOffset=[g.offset[0]+dx,g.offset[1]+dy];
    }else if(g.kind==='handle'){
      const settings=this.editor.views.get(g.key);
      if(!settings)return;
      if(g.handleParent&&g.handleSide){
        settings.childGroupPositions??={};
        settings.childGroupPositions[g.handleParent]??={};
        const base=g.childGroupPosition??[0,0];
        settings.childGroupPositions[g.handleParent][g.handleSide]=[
          base[0]+dx,base[1]+dy];
      }else settings.offset=[g.layoutOffset[0]+dx,g.layoutOffset[1]+dy];
    }else if(g.kind==='node'){
      const settings=this.editor.views.get(g.key);
      if(!settings)return;
      settings.positions??={};settings.nodeModes??={};
      settings.positions[g.ref]=[g.position[0]+dx,g.position[1]+dy];
      settings.nodeModes[g.ref]=false;
    }
    this.editor.renderProjectionOverview();
  }
  end(event,cancel){
    const g=this.drag;if(!g||event.pointerId!==g.pointerId)return;
    this.drag=null;
    if(g.moved)this.suppressClickUntil=performance.now()+300;
    if(cancel){
      if(g.kind==='frame'){
        const raw=this.editor.projections.sources[g.source]?.instances
          .find(row=>row.id===g.instanceId);
        if(raw)raw.canvasOffset=g.offset;
      }else if(g.kind==='handle'){
        const settings=this.editor.views.get(g.key);
        if(settings){
          if(g.handleParent&&g.handleSide){
            settings.childGroupPositions??={};
            settings.childGroupPositions[g.handleParent]??={};
            settings.childGroupPositions[g.handleParent][g.handleSide]=
              g.childGroupPosition??[0,0];
          }else settings.offset=g.layoutOffset;
        }
      }else if(g.kind==='node'){
        const settings=this.editor.views.get(g.key);
        if(settings){
          if(g.oldPosition)settings.positions[g.ref]=g.oldPosition;
          else delete settings.positions?.[g.ref];
          if(g.oldMode===undefined)delete settings.nodeModes?.[g.ref];
          else settings.nodeModes[g.ref]=g.oldMode;
        }
      }else this.camera.set(g.source,g.box);
    }else if(g.moved){
      if(g.kind==='frame')this.editor.projections.persist();
      if(g.kind==='node'||g.kind==='handle'){
        this.editor.persistView();
        if(this.editor.projections.active(g.source)?.id===g.instanceId
          &&this.editor.focusKey()===g.key)this.editor.render({updateOverview:false});
      }
      if(g.kind==='pan')this.persistCamera();
    }
    // A pointerdown/up with no drag must preserve the original SVG node
    // until the browser dispatches click/dblclick/contextmenu. Replacing
    // it here silently breaks selection and keyboard-assisted operations.
    if(g.moved||cancel)this.editor.renderProjectionOverview();
  }
  wheel(event){
    const svg=this.svg();
    if(!svg||!this.editor.source||this.drag)return;
    event.preventDefault();
    this.ensureViewBox();
    const box=this.viewBox(),matrix=svg.getScreenCTM();
    if(!box||!matrix)return;
    const [x,y]=point(event,matrix.inverse());
    const raw=event.deltaMode===1?event.deltaY*16
      :event.deltaMode===2?event.deltaY*svg.clientHeight:event.deltaY;
    const factor=Math.exp(Math.max(-12,Math.min(12,raw/100))
      *this.editor.mousePreferences.wheelZoomSpeed);
    const scale=Math.max(150/box[2],Math.min(50000/box[2],factor));
    const next=[x-(x-box[0])*scale,y-(y-box[1])*scale,
      box[2]*scale,box[3]*scale];
    this.camera.set(this.editor.source.id,next);
    svg.setAttribute('viewBox',next.join(' '));
    this.persistCamera();
  }
}
