// Noncanonical simulation VALUEs, keyed by exact owner-scoped Property address.
// Canonical CW never contains these mutable runtime observations.
const STORAGE_KEY='structure.cw2d.simulation_values.v1';

function exactAddress(entityRef,propertyRef){
  if(typeof entityRef!=='string'||!entityRef
    ||typeof propertyRef!=='string'||!propertyRef)
    throw Error('Simulation VALUE requires exact {entity_ref, property_ref}');
  return JSON.stringify([entityRef,propertyRef]);
}

export class RuntimeValueStore{
  constructor(storage=globalThis.localStorage){
    this.storage=storage;
    this.sources={};
    try{
      const saved=JSON.parse(storage.getItem(STORAGE_KEY)||'{}');
      if(saved&&typeof saved==='object'&&!Array.isArray(saved))
        this.sources=saved;
    }catch{this.sources={};}
  }

  get(sourceId,entityRef,propertyRef){
    const key=exactAddress(entityRef,propertyRef);
    const values=this.sources[sourceId];
    if(!values||!Object.hasOwn(values,key))return {present:false};
    return {present:true,value:structuredClone(values[key])};
  }

  set(sourceId,document,entityRef,propertyRef,value){
    const key=exactAddress(entityRef,propertyRef);
    if(typeof sourceId!=='string'||!sourceId)throw Error('CW source required');
    const entity=document?.entities?.find(item=>item.id===entityRef);
    if(!entity?.properties?.some(item=>item.id===propertyRef))
      throw Error('Simulation VALUE target does not resolve in canonical CW');
    if(value===undefined)throw Error('VALUE must be explicit; clear instead');
    const snapshot=structuredClone(value);
    const json=JSON.stringify(snapshot);
    if(json===undefined)throw Error('Simulation VALUE must be JSON-compatible');
    if(!this.sources[sourceId])this.sources[sourceId]={};
    this.sources[sourceId][key]=snapshot;
    this.persist();
    return snapshot;
  }

  clear(sourceId,entityRef,propertyRef){
    const key=exactAddress(entityRef,propertyRef);
    if(this.sources[sourceId]){
      delete this.sources[sourceId][key];
      if(!Object.keys(this.sources[sourceId]).length)
        delete this.sources[sourceId];
      this.persist();
    }
  }

  persist(){
    try{this.storage.setItem(STORAGE_KEY,JSON.stringify(this.sources));}
    catch(error){throw Error('Simulation VALUE persistence failed: '+error.message);}
  }
}
