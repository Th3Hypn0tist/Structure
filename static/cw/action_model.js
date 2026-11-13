// Structure presentation action catalog shared across WebSVG and S3D.
// This registry does not invent CW semantics or write canonical data.
export const CW_ACTIONS=Object.freeze([
  {id:'entity.create',label:'Create Entity',group:'Entity',need:'nodeTypes'},
  {id:'entity.delete',label:'Delete Entity',group:'Entity',select:1,need:'entity'},
  {id:'property.create',label:'Create Property',group:'Property',need:'propertyOwner'},
  {id:'property.edit',label:'Edit Property',group:'Property',need:'property'},
  {id:'property.delete',label:'Delete Property',group:'Property',need:'property'},
  {id:'property.batch',label:'Batch Property',group:'Property',min:2},
  {id:'link.create',label:'Create Link',group:'Link',need:'links'},
  {id:'link.batch',label:'Batch Link',group:'Link',min:1,need:'linkBatch'},
  {id:'link.manage',label:'Manage Link',group:'Link',need:'linkOwner'},
  {id:'merge.check',label:'Merge preflight',group:'Entity',select:2,write:false},
  {id:'merge.execute',label:'Merge Entities',group:'Entity',select:2},
  {id:'projection.create',label:'Add Projection',group:'Projection',write:false},
  {id:'source.reload',label:'Reload CW',group:'Source',write:false},
  {id:'source.export',label:'Export CW',group:'Source',write:false},
]);
const byId=new Map(CW_ACTIONS.map(a=>[a.id,a]));
export function canonicalActions(context,{includeDisabled=false}={}){
  if(!context||typeof context!=='object')
    throw Error('Structure action context missing');
  const count=context.selection_count??0;
  if(!Number.isInteger(count)||count<0)throw Error('Invalid Entity selection count');
  return CW_ACTIONS.map(action=>{
    let reason=null;
    if(!context.source_id)reason='No canonical CW source';
    else if(!context.handlers?.[action.id])reason='Unavailable on this surface';
    else if(context.busy)reason='Canonical operation in progress';
    else if(action.write!==false&&context.read_only)reason='Read-only CW source';
    else if(action.write!==false&&!context.accepted_revision)
      reason='Accepted canonical revision missing';
    else if(action.select!=null&&count!==action.select)
      reason='Requires '+action.select+' exact Entity selections';
    else if(action.min!=null&&count<action.min)
      reason='Requires at least '+action.min+' exact Entity selections';
    else if(action.need&&!context.capabilities?.[action.need])
      reason='Canonical selection or mounted Ruleset unavailable';
    return {...action,enabled:reason===null,reason};
  }).filter(action=>includeDisabled||action.enabled);
}
export async function dispatchCanonicalAction(id,context){
  if(!byId.has(id))throw Error('Unknown Structure action: '+id);
  const action=canonicalActions(context,{includeDisabled:true}).find(a=>a.id===id);
  if(!action.enabled)throw Error(action.label+': '+action.reason);
  return context.handlers[id]();
}
