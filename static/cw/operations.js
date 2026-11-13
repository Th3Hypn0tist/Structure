// Shared Structure canonical write transport for every renderer.
// This adapter is not a CW semantic writer. The server's CWEditorStore is the
// only candidate validation, revision checking and atomic commit authority.
const ENDPOINTS=Object.freeze({
  replace_document:'/api/cw/model/replace',
  create_entity:'/api/cw/entity/create',
  delete_entity:'/api/cw/entity/delete',
  create_property:'/api/cw/property/create',
  batch_create_properties:'/api/cw/property/batch-create',
  mutate:'/api/cw/mutate',
  delete_property:'/api/cw/property/delete',
});

export async function commitCwOperation(operation,payload) {
  const url=ENDPOINTS[operation];
  if(!url)throw Error('Unsupported Structure CW write operation: '+operation);
  if(!payload||typeof payload!=='object'||Array.isArray(payload))
    throw Error('CW write payload must be an object');
  if(typeof payload.source_id!=='string'||!payload.source_id)
    throw Error('CW write requires canonical source_id');
  if(typeof payload.expected_revision!=='string'
    ||!/^[a-f0-9]{64}$/.test(payload.expected_revision))
    throw Error('CW write requires an accepted SHA-256 expected_revision');

  const response=await fetch(url,{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify(payload),
  });
  let result;
  try{result=await response.json();}
  catch{throw Error('CW write returned invalid JSON (HTTP '+response.status+')');}
  if(!response.ok||result?.ok!==true)
    throw Error(result?.error||'CW write rejected (HTTP '+response.status+')');
  if(!result.projection
    ||typeof result.projection.source_revision!=='string'
    ||!/^[a-f0-9]{64}$/.test(result.projection.source_revision))
    throw Error('CW write accepted without a coherent projection revision');
  return result;
}
