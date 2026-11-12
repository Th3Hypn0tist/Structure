// Structure projection-instance state. Noncanonical: never authors CW semantics.
import {
  projectionInstances,projectionInstance,nextProjectionInstanceId,
  insertProjectionInstance,replaceProjectionInstance,removeProjectionInstance,
  projectionInstanceDescriptor,
} from './projection_registry.js';
// A source may have multiple independent Presentation instances of the same Entities.
const STORAGE_KEY='structure.cw2d.projection_instances.v1';
const clone=value=>structuredClone(value);
const fields=['focus','page','topology','layout','camera','showLinks','linkFilter',
  'hiddenLinkTypes','eventsVisible','structureTreeVisible','verticalSort',
  'hierarchyStates','collapseEqual','canvasOffset','visible'];

export class CwProjectionInstances {
  constructor(storage=globalThis.localStorage){
    this.storage=storage;
    try{
      const raw=JSON.parse(storage.getItem(STORAGE_KEY)||'{}');
      this.sources=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    }catch{this.sources={};}
  }
  persist(){
    try{this.storage.setItem(STORAGE_KEY,JSON.stringify(this.sources));}
    catch(error){throw Error('Projection instance persistence failed: '+error.message);}
  }
  ensure(sourceId,defaults){
    if(!this.sources[sourceId]||!Array.isArray(this.sources[sourceId].instances)){
      this.sources[sourceId]={
        serial:1,active:'p1',
        instances:[{id:'p1',name:'Projection 1',canvasOffset:[0,0],visible:true,
          hiddenLinkTypes:{},eventsVisible:true,structureTreeVisible:true,
          verticalSort:'structure_tree',...clone(defaults)}],
      };
      this.persist();
    }
    return this.sources[sourceId];
  }
  list(sourceId){
    return projectionInstances(this.sources[sourceId]?.instances??[]).map(clone);
  }
  descriptors(sourceId){
    return this.list(sourceId).map(instance=>projectionInstanceDescriptor(
      instance,{sourceId,rendererId:'websvg'}));
  }
  active(sourceId){
    const source=this.sources[sourceId];
    return projectionInstance(source?.instances??[],source?.active??'p1')
      ??source?.instances[0]??null;
  }
  updateInstance(sourceId,id,values){
    const source=this.sources[sourceId];
    const instance=source?.instances.find(item=>item.id===id);
    if(!instance)throw Error('Projection instance missing: '+id);
    if(Object.hasOwn(values,'visible')){
      if(typeof values.visible!=='boolean')throw Error('Projection visibility must be boolean');
      if(!values.visible&&instance.visible!==false
        &&source.instances.filter(row=>row.visible!==false).length<=1)
        throw Error('At least one Projection of the CW must remain visible');
    }
    if(Object.hasOwn(values,'canvasOffset')){
      const offset=values.canvasOffset;
      if(!Array.isArray(offset)||offset.length!==2
        ||offset.some(value=>typeof value!=='number'||!Number.isFinite(value)))
        throw Error('Projection canvas offset must be two finite coordinates');
    }
    if(Object.hasOwn(values,'hiddenLinkTypes')){
      const hidden=values.hiddenLinkTypes;
      if(!hidden||Array.isArray(hidden)||typeof hidden!=='object'
        ||Object.entries(hidden).some(([type,value])=>!type||value!==true))
        throw Error('Hidden Link types must be a map of non-empty type refs to true');
    }
    if(Object.hasOwn(values,'verticalSort')
      &&(typeof values.verticalSort!=='string'||!values.verticalSort.trim()))
      throw Error('Vertical Sort requires a topology reference');
    for(const key of ['eventsVisible','structureTreeVisible']){
      if(Object.hasOwn(values,key)&&typeof values[key]!=='boolean')
        throw Error(key+' must be boolean');
    }
    const changes={};
    for(const key of fields)if(Object.hasOwn(values,key))changes[key]=clone(values[key]);
    source.instances=replaceProjectionInstance(source.instances,id,changes);
    this.persist();
    return clone(projectionInstance(source.instances,id));
  }
  update(sourceId,values){
    const active=this.active(sourceId);
    if(!active)throw Error('Active Projection instance missing');
    return this.updateInstance(sourceId,active.id,values);
  }
  select(sourceId,id){
    const source=this.sources[sourceId];
    if(!projectionInstance(source?.instances??[],id))throw Error('Projection instance missing: '+id);
    source.active=id;this.persist();
    return clone(this.active(sourceId));
  }
  create(sourceId,values){
    const source=this.sources[sourceId];
    if(!source)throw Error('CW source has no Projection instances');
    const id=nextProjectionInstanceId(source.instances,{
      prefix:'p',start:Math.max(2,Number(source.serial)||1)+0,
    });
    const serial=Number(id.slice(1));
    const name=String(values.name??'').trim()||'Projection '+serial;
    const instance={id,name,focus:values.focus,page:0,
      topology:values.topology,layout:values.layout,
      camera:{x:0,y:0,zoom:1},showLinks:true,linkFilter:'*',
      hiddenLinkTypes:{},eventsVisible:true,structureTreeVisible:true,
      verticalSort:'structure_tree',collapseEqual:false,visible:true,
      canvasOffset:[(source.instances.length)*800,0],
      hierarchyStates:{[values.topology]:{root:values.focus,page:0}}};
    source.instances=insertProjectionInstance(source.instances,instance);
    source.serial=Math.max(Number(source.serial)||1,serial);
    source.active=id;
    this.persist();
    return clone(instance);
  }
  remove(sourceId,id){
    const source=this.sources[sourceId];
    if(!source)throw Error('CW source has no Projection instances');
    source.instances=removeProjectionInstance(source.instances,id);
    if(source.active===id)source.active=source.instances[0].id;
    this.persist();
    return clone(this.active(sourceId));
  }
}
