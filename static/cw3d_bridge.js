// CW-only 2D -> 3D source bridge. Message transports a source reference,
// never a duplicated canonical model or independent semantic authority.
// The legacy 3D surface consumes the same server-validated CW projection.
import {WorkspaceSources} from './cw_sources.js';
import {state} from './structure_runtime.js';
import {displayProjectionModel,
  CW_RULESET_CONTEXT,GENERAL_CONTEXT} from './cw/ruleset_scope.js';

const TYPE='structure:cw3d:mount-source';
const RESULT='structure:cw3d:mount-result';
const sourceIdValid=id=>typeof id==='string'&&id.length>0&&id.length<=160
  &&/^[A-Za-z0-9._:-]+$/.test(id);
const waitWorkspace=async()=>{
  for(let i=0;i<120;i++){
    if(state.workspace)return;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw Error('3D workspace did not initialize');
};

window.addEventListener('message',async event=>{
  if(event.source!==window.parent||event.origin!==location.origin)return;
  const data=event.data;
  if(data?.type!==TYPE)return;
  const sourceId=data.source_id;
  if(!sourceIdValid(sourceId))return;
  const reply=(ok,message)=>window.parent.postMessage({
    type:RESULT,source_id:sourceId,ok,message,
  },location.origin);
  try{
    await waitWorkspace();
    const response=await fetch('/api/cw/representation?source_id='+
      encodeURIComponent(sourceId),{cache:'no-store'});
    const body=await response.json();
    if(!response.ok||body.ok!==true||!body.projection)
      throw Error(body.error??'CW projection unavailable');
    const requestedScope=data.ruleset_context===CW_RULESET_CONTEXT
      ?CW_RULESET_CONTEXT:GENERAL_CONTEXT;
    // Validated CW projection is necessary but not sufficient for the
    // privileged display scope: require its mounted package context.
    const scope=requestedScope===CW_RULESET_CONTEXT
      &&body.projection?.format_context?.package===true
      ?CW_RULESET_CONTEXT:GENERAL_CONTEXT;
    const visibleProjection=displayProjectionModel(body.projection,scope);
    const descriptor={id:sourceId,
      name:typeof data.source_name==='string'
        ?data.source_name.slice(0,160):sourceId,
      transport:'cw',visible:true,read_only:false};
    // Reuse the mounted model reference, retaining the existing 3D instance.
    // Switching CW packages must not expose a previous package's scoped
    // LOGIC projection. Keep all other mounted source models isolated.
    for(const other of state.workspace.sources??[]){
      if(other.id!==sourceId&&other.visible===true)
        WorkspaceSources.setSourceVisible(other.id,false);
    }
    if(state.workspace.sources?.some(source=>source.id===sourceId)){
      WorkspaceSources.replaceProjectionModel(sourceId,visibleProjection);
      WorkspaceSources.setSourceVisible(sourceId,true);
    }else WorkspaceSources.mountProjectionSource(descriptor,visibleProjection);
    WorkspaceSources.fitSourcesToView();
    reply(true,'CW projection mounted in 3D');
  }catch(error){
    reply(false,String(error.message??error));
  }
});
