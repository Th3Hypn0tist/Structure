// Structure projection-instance state. Noncanonical: never authors CW semantics.
// A source may have multiple independent Presentation instances of the same Entities.
const STORAGE_KEY='structure.cw2d.projection_instances.v1';
const clone=value=>structuredClone(value);
const fields=['focus','page','topology','layout','camera','showLinks','linkFilter','hierarchyStates','collapseEqual'];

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
        instances:[{id:'p1',name:'Projection 1',...clone(defaults)}],
      };
      this.persist();
    }
    return this.sources[sourceId];
  }
  list(sourceId){
    return this.sources[sourceId]?.instances.map(clone)??[];
  }
  active(sourceId){
    const source=this.sources[sourceId];
    return source?.instances.find(item=>item.id===source.active)??source?.instances[0]??null;
  }
  update(sourceId,values){
    const instance=this.active(sourceId);
    if(!instance)throw Error('Active Projection instance missing');
    for(const key of fields)if(Object.hasOwn(values,key))instance[key]=clone(values[key]);
    this.persist();
    return clone(instance);
  }
  select(sourceId,id){
    const source=this.sources[sourceId];
    if(!source?.instances.some(item=>item.id===id))throw Error('Projection instance missing: '+id);
    source.active=id;this.persist();
    return clone(this.active(sourceId));
  }
  create(sourceId,values){
    const source=this.sources[sourceId];
    if(!source)throw Error('CW source has no Projection instances');
    const id='p'+String(++source.serial);
    const name=String(values.name??'').trim()||'Projection '+source.serial;
    const instance={id,name,focus:values.focus,page:0,
      topology:values.topology,layout:values.layout,
      camera:{x:0,y:0,zoom:1},showLinks:true,linkFilter:'*',
      collapseEqual:false,
      hierarchyStates:{[values.topology]:{root:values.focus,page:0}}};
    source.instances.push(instance);
    source.active=id;
    this.persist();
    return clone(instance);
  }
  remove(sourceId,id){
    const source=this.sources[sourceId];
    if(!source||source.instances.length<2)throw Error('Cannot remove the last Projection');
    if(!source.instances.some(item=>item.id===id))throw Error('Projection instance missing');
    source.instances=source.instances.filter(item=>item.id!==id);
    if(source.active===id)source.active=source.instances[0].id;
    this.persist();
    return clone(this.active(sourceId));
  }
}
