// CW-native canonical authoring controls.
// Workspace remains projection/session state only; all authoring capabilities are derived from mounted CW Format + Model.
import { SDOM, $, state, status, fetchJson, assertWorkspace } from './structure_runtime.js';
import { WorkspaceSources } from './cw_sources.js';
import { StructureRenderBatch } from './structure_render_batch.js';
import { CWLinkGesture } from './cw_link_gesture.js';
import {CWLinkBatchGesture} from './cw_link_batch_gesture.js';
import {availableCanonicalLinkBatchRules} from './cw/link_candidates.js';
import {commitCwOperation} from './cw/operations.js';
import {prepareCanonicalEntity,prepareCanonicalProperty}
  from './cw/entity_property.js';
import {canonicalActions,dispatchCanonicalAction} from './cw/action_model.js';
import {availableCanonicalPropertyBatchChoices,prepareCanonicalPropertyBatch}
  from './cw/property_batch.js';
import {
  canonicalLinkProperty,editableCanonicalLink,
  prepareCanonicalLinkMetadataEdit,prepareCanonicalLinkEndpointEdit,
  commitCanonicalLinkValue,commitCanonicalLinkDelete,
} from './cw/link_management.js';
import { reportStructureError } from './ui_shell.js';
import {isLogicEntityRef,mentionsLogic,isRulesetContext,
  displayDocument} from './cw/ruleset_scope.js';

function sourceDescriptor(sourceId) {
  return assertWorkspace().sources.find(source => source.id === sourceId) || null;
}
function activeContext() { return WorkspaceSources.activeProjectionContext(); }
function authoringContext() {
  const context = activeContext();
  const sourceId = context?.instance?.source_id || null;
  if (!sourceId) throw new Error('Select a projected CW node first');
  const source = sourceDescriptor(sourceId);
  if (!source) throw new Error(`CW source not found: ${sourceId}`);
  if (source.read_only) throw new Error(`CW source is read-only: ${source.name || source.id}`);
  const catalog = context?.model?.authoring_catalog;
  if (!catalog || typeof catalog !== 'object') throw new Error('Mounted CW projection has no package-derived authoring catalog');
  if (!isRulesetContext(source.ruleset_context)
    &&isLogicEntityRef(context?.node?.canonical_ref))
    throw new Error('#LOGIC editing requires CW Ruleset context');
  return { context, source, catalog,
    source_revision:WorkspaceSources.acceptedSourceRevision(sourceId) };
}
function activeSource() { return authoringContext().source; }
function activeCanonicalEntity() {
  const current = authoringContext();
  const ref = current.context?.node?.canonical_ref || null;
  if (!ref) throw new Error('Select one canonical CW Entity first');
  return { ...current, entity_ref: ref };
}
function replaceProjection(sourceId, payload, reason) {
  if (!payload?.projection) throw new Error('CW authoring response is missing projection');
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  StructureRenderBatch.invalidate(reason);
}
function field(label, input) {
  return SDOM.h('label', { className: 'cw-authoring-field' }, [SDOM.h('span', { text: label }), input]);
}
function textInput(value = '', placeholder = '') { return SDOM.input({ type: 'text', value, placeholder }); }
function jsonInput(value = {}) {
  const input = document.createElement('textarea');
  input.rows = 10;
  input.spellcheck = false;
  input.value = JSON.stringify(value, null, 2);
  return input;
}
function selectInput(items, valueFor = item => item, labelFor = item => String(item)) {
  const select = document.createElement('select');
  for (const item of items) {
    const option = document.createElement('option');
    option.value = valueFor(item);
    option.textContent = labelFor(item);
    select.appendChild(option);
  }
  return select;
}
function readonlyValue(value) {
  const input = textInput(value);
  input.readOnly = true;
  return input;
}
function parseJsonObject(input, label) {
  let parsed;
  try { parsed = JSON.parse(input.value); }
  catch (error) { throw new Error(`invalid ${label} JSON: ${error.message}`); }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error(`${label} JSON must be an object`);
  return parsed;
}
function uniqueRuleset(catalog, propertyType) {
  const matches = (catalog.property_rulesets || []).filter(rule => rule.property_type_ref === propertyType);
  if (matches.length !== 1) throw new Error(`Package Format must expose exactly one ${propertyType} Property Ruleset; found ${matches.length}`);
  return matches[0];
}
function dialog(title, body, onSubmit) {
  const element = document.createElement('dialog');
  element.className = 'cw-authoring-dialog';
  const form = SDOM.h('form', { attrs: { method: 'dialog' } }, [SDOM.h('h3', { text: title }), ...body]);
  const cancel = SDOM.button('Cancel', { type: 'button' });
  const submit = SDOM.button('Apply', { type: 'submit' });
  form.appendChild(SDOM.h('div', { className: 'cw-authoring-actions' }, [cancel, submit]));
  element.appendChild(form);
  document.body.appendChild(element);
  cancel.onclick = () => element.close('cancel');
  form.addEventListener('submit', async event => {
    event.preventDefault(); submit.disabled = true;
    try { await onSubmit(); element.close('ok'); }
    catch (error) { reportStructureError(error, { type: 'cw_authoring' }); status(`CW authoring rejected: ${error.message}`); }
    finally { submit.disabled = false; }
  });
  element.addEventListener('close', () => element.remove(), { once: true });
  element.showModal();
  return element;
}

function openCreateEntity() {
  let current;
  try { current = authoringContext(); } catch (error) { status(error.message); return; }
  const nodeTypes = current.catalog.node_types || [];
  if (!nodeTypes.length) { status('Package Format exposes no NodeTypes'); return; }
  const id = textInput('', '#ABS:NewEntity');
  const name = textInput('', 'New Entity');
  const nodeType = selectInput(nodeTypes);
  const artifact = textInput('', 'optional, e.g. ABS/NewEntity.cw');
  dialog('Create CW Entity', [
    SDOM.h('div', { className: 'muted', text: current.source.name || current.source.id }),
    field('Canonical ID', id), field('Name', name), field('NodeType', nodeType), field('Artifact ref', artifact),
  ], async () => {
    const entityId = id.value.trim(); const entityName = name.value.trim(); const entityTypeRef = nodeType.value;
    if (!entityId || !entityName || !entityTypeRef) throw new Error('ID, Name and NodeType are required');
    if (!isRulesetContext(current.source.ruleset_context)&&isLogicEntityRef(entityId))
      throw new Error('#LOGIC creation requires CW Ruleset context');
    const entity=prepareCanonicalEntity({
      id:entityId,name:entityName,entity_type_ref:entityTypeRef,
    });
    const payload=await commitCwOperation('create_entity',{
      source_id:current.source.id,
      expected_revision:current.source_revision,
      artifact_ref:artifact.value.trim()||null,entity,
    });
    replaceProjection(current.source.id, payload, `cw_entity_created:${entityId}`);
    WorkspaceSources.fitSourcesToView(); status(`CW Entity created: ${entityId}`);
  });
}
async function fetchActiveEntity() {
  const descriptor = activeCanonicalEntity();
  const payload = await fetchJson('/api/cw/entity', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: descriptor.source.id,
      entity_ref: descriptor.entity_ref }),
  });
  if(payload.source_revision!==descriptor.source_revision
    ||WorkspaceSources.acceptedSourceRevision(descriptor.source.id)!==descriptor.source_revision)
    throw new Error('CW changed while opening Entity; Reload CW before editing');
  const current=activeContext();
  if(current?.instance?.source_id!==descriptor.source.id
    ||current?.node?.canonical_ref!==descriptor.entity_ref)
    throw new Error('CW selection changed while opening Entity; select again');
  const scoped=displayDocument({entities:[payload.entity]},
    descriptor.source.ruleset_context);
  if(!scoped.entities.length)
    throw new Error('#LOGIC cannot be edited outside CW Ruleset context');
  return { ...descriptor, entity: scoped.entities[0] };
}
async function createProperty(descriptor, property, reason) {
  const payload=await commitCwOperation('create_property',{
    source_id:descriptor.source.id,
    expected_revision:descriptor.source_revision,
    owner_entity_ref:descriptor.entity_ref,property,
  });
  replaceProjection(descriptor.source.id, payload, reason);
  return payload;
}
async function openCreateProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  // Link has one dedicated canonical authoring path. The generic Property
  // editor must not create a second Link interpretation.
  const rules=(descriptor.catalog.property_rulesets??[])
    .filter(rule=>rule.property_type_ref!=='link');
  if (!rules.length) { status('Package Format exposes no Property Rulesets'); return; }
  const id = textInput('', 'PROPERTY_ID');
  const ruleset = selectInput(rules, rule => rule.id, rule => `${rule.id} · ${rule.property_type_ref}`);
  const type = readonlyValue(rules[0].property_type_ref);
  const value = jsonInput({ properties: {} });
  ruleset.onchange = () => { type.value = rules.find(rule => rule.id === ruleset.value)?.property_type_ref || ''; };
  dialog('Create CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }),
    field('Property ID', id), field('Ruleset', ruleset), field('Property type', type), field('Value JSON', value),
  ], async () => {
    const rule = rules.find(item => item.id === ruleset.value);
    if (!rule) throw new Error('Selected Ruleset does not resolve in package authoring catalog');
    const propertyId = id.value.trim(); if (!propertyId) throw new Error('Property ID is required');
    const authoredValue=parseJsonObject(value,'Property value');
    if(!isRulesetContext(descriptor.source.ruleset_context)
      &&mentionsLogic(authoredValue))
      throw new Error('#LOGIC Property references require CW Ruleset context');
    const property=prepareCanonicalProperty({
      id:propertyId,rule,value:authoredValue,
    });
    await createProperty(descriptor,property,
      `cw_property_created:${descriptor.entity_ref}:${propertyId}`);
    status(`CW Property created: ${descriptor.entity_ref} / ${propertyId}`);
  });
}
async function openCreateEvent() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  let rule;
  try { rule = uniqueRuleset(descriptor.catalog, 'event'); } catch (error) { status(error.message); return; }
  const id = textInput('', 'EVENT_NAME');
  const eventType = textInput('', 'event_type');
  dialog('Create CW Event', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref} · ${rule.id}` }),
    field('Event Property ID', id), field('event_type_ref', eventType),
  ], async () => {
    const propertyId = id.value.trim(); const eventTypeRef = eventType.value.trim();
    if (!propertyId || !eventTypeRef) throw new Error('Event Property ID and event_type_ref are required');
    const property=prepareCanonicalProperty({
      id:propertyId,rule,
      value:{event_type_ref:eventTypeRef,properties:{}},
    });
    await createProperty(descriptor,property,
      `cw_event_created:${descriptor.entity_ref}:${propertyId}`);
    status(`CW Event created: ${descriptor.entity_ref} / ${propertyId}`);
  });
}
async function openCreateLink() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  const rules = descriptor.catalog.link_rulesets || [];
  if (!rules.length) { status('Package Format exposes no Link Rulesets'); return; }
  const id = textInput('', 'LINK_NAME');
  const ruleset = selectInput(rules, rule => rule.id, rule => `${rule.link_type_ref || '?'} · ${rule.id}`);
  const linkType=textInput(rules[0].link_type_ref==='*'
    ?'':rules[0].link_type_ref||'');
  linkType.readOnly=rules[0].link_type_ref!=='*';
  const extra = jsonInput({});
  ruleset.onchange=()=>{
    const selected=rules.find(rule=>rule.id===ruleset.value);
    linkType.readOnly=selected?.link_type_ref!=='*';
    linkType.value=selected?.link_type_ref==='*'
      ?'':selected?.link_type_ref??'';
  };
  dialog('Create CW Link', [
    SDOM.h('div', { className: 'muted', text: `Selected Entity: ${descriptor.entity_ref} · Link owner is Ruleset-defined` }),
    field('Link Property ID', id), field('Link Ruleset', ruleset), field('link_type_ref', linkType),
    field('Additional value fields JSON', extra),
    SDOM.h('small', { className: 'muted', text: 'Select parent_ref then child_ref. The mounted Ruleset defines specialized meaning. Open RULESET_LINK requires an explicit relation label; the selected Entity declares the Link. Esc cancels.' }),
  ], async () => {
    const rule = rules.find(item => item.id === ruleset.value);
    if(!rule?.link_type_ref)throw Error('Selected Link Ruleset has no link_type_ref');
    const relation=linkType.value.trim();
    if(!relation||relation==='*'
      ||(rule.link_type_ref!=='*'&&relation!==rule.link_type_ref))
      throw Error('A relation label compatible with the Ruleset is required');
    if(descriptor.catalog.forbidden_link_types?.includes(relation))
      throw Error('The mounted package forbids this Link relation');
    const propertyId = id.value.trim(); if (!propertyId) throw new Error('Link Property ID is required');
    const additional = parseJsonObject(extra, 'Additional Link value fields');
    if(!isRulesetContext(descriptor.source.ruleset_context)
      &&mentionsLogic(additional))
      throw new Error('#LOGIC Link references require CW Ruleset context');
    CWLinkGesture.begin({
      source_id: descriptor.source.id, expected_revision:descriptor.source_revision,
      owner_entity_ref: descriptor.entity_ref,
      property_id: propertyId,
      rule,link_type_ref:relation,
      additional,
    });
  });
}
function openBatchLink(){
  let context;
  try{context=authoringContext();}
  catch(error){status(error.message);return;}
  const rules=availableCanonicalLinkBatchRules(context.catalog);
  if(!rules.length){
    status('No mounted Entity-to-Entity Link Ruleset is available');
    return;
  }
  const ruleset=selectInput(rules,rule=>rule.id,
    rule=>`${rule.link_type_ref} · ${rule.id}`);
  const relation=textInput('');
  const owner=selectInput(['parent','child']);
  const sync=()=>{
    const rule=rules.find(item=>item.id===ruleset.value);
    relation.readOnly=rule?.link_type_ref!=='*';
    relation.value=rule?.link_type_ref==='*'?'':rule?.link_type_ref??'';
    owner.disabled=rule?.link_type_ref!=='*';
  };
  ruleset.onchange=sync;
  sync();
  dialog('Batch canonical Links',[
    SDOM.h('div',{className:'muted',text:
      'Select child Entities first. Then click the parent_ref Entity.'}),
    field('Mounted Link Ruleset',ruleset),
    field('Relation label / #topology ref',relation),
    field('Generic declaring endpoint',owner),
  ],async()=>{
    const current=authoringContext();
    if(current.source.id!==context.source.id)
      throw Error('Active CW source changed before starting Batch Link');
    CWLinkBatchGesture.begin({
      rule_id:ruleset.value,
      link_type_ref:relation.value.trim(),
      generic_owner_slot:owner.value,
    });
  });
}
// Direct Entity-scoped Link management. The same exact Property identity
// and mutation plans are shared with 2D authoring; the server's accepted CW
// snapshot is always the final semantic and transactional authority.
async function resolveLinkEndpoint(descriptor,input){
  let endpoint;
  try{endpoint=JSON.parse(input.value);}
  catch{throw Error('Replacement endpoint must be a JSON identity object');}
  if(!endpoint||typeof endpoint!=='object'
    ||!['main','prop'].includes(endpoint.type)
    ||typeof endpoint.entity_ref!=='string'||!endpoint.entity_ref)
    throw Error('Endpoint must specify type main/prop and entity_ref');
  if(endpoint.type==='prop'&&(typeof endpoint.property_ref!=='string'
    ||!endpoint.property_ref))
    throw Error('Property endpoint requires owner-local property_ref');
  const requested=await fetchJson('/api/cw/entity',{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({source_id:descriptor.source.id,
      entity_ref:endpoint.entity_ref}),
  });
  if(requested.source_revision!==descriptor.source_revision
    ||WorkspaceSources.acceptedSourceRevision(descriptor.source.id)
      !==descriptor.source_revision)
    throw Error('CW changed during endpoint resolution; reload before mutation');
  if(endpoint.type==='prop'){
    const properties=requested.entity?.properties??[];
    if(properties.filter(item=>item?.id===endpoint.property_ref).length!==1)
      throw Error('Canonical Property endpoint does not resolve uniquely');
  }
  return endpoint.type==='main'
    ?{type:'main',entity_ref:endpoint.entity_ref}
    :{type:'prop',entity_ref:endpoint.entity_ref,
      property_ref:endpoint.property_ref};
}
async function openManageLink(){
  let descriptor;
  try{descriptor=await fetchActiveEntity();}
  catch(error){status(error.message);return;}
  const links=(descriptor.entity.properties??[])
    .filter(p=>p?.property_type_ref==='link');
  if(!links.length){
    status('Selected Entity has no canonical Link Properties');return;
  }
  const selected=selectInput(links,
    p=>p.id,p=>p.id+' · '+(p.value?.link_type_ref??'?'));
  const actions=[
    {id:'metadata',label:'Edit Link metadata'},
    {id:'parent_ref',label:'Rewire parent_ref'},
    {id:'child_ref',label:'Rewire child_ref'},
    {id:'delete',label:'Delete Link'},
  ];
  const action=selectInput(actions,item=>item.id,item=>item.label);
  const meta=jsonInput(links[0].value?.properties??{});
  const endpoint=jsonInput({type:'main',entity_ref:''});
  endpoint.rows=4;
  const refresh=()=>{
    const prop=links.find(item=>item.id===selected.value);
    meta.value=JSON.stringify(prop?.value?.properties??{},null,2);
    const slot=action.value;
    meta.disabled=slot!=='metadata';
    endpoint.disabled=!['parent_ref','child_ref'].includes(slot);
  };
  selected.onchange=refresh;
  action.onchange=refresh;
  refresh();
  dialog('Manage canonical Link',[
    SDOM.h('div',{className:'muted',text:
      'Exact identity: '+descriptor.entity_ref+' / owner-local Link Property'}),
    field('Link Property',selected),
    field('Operation',action),
    field('Link value.properties JSON',meta),
    field('Replacement endpoint JSON (type, entity_ref, property_ref)',endpoint),
    SDOM.h('small',{className:'muted',text:
      'Rewire preserves the Link id, Ruleset and other value fields. '+
      'Deletion and modification are revision-checked, atomic and rejected '+
      'if the accepted CW contract is violated.'}),
  ],async()=>{
    const property=canonicalLinkProperty(descriptor.entity,selected.value);
    if(descriptor.entity.status==='locked'||property.status==='locked')
      throw Error('Locked Entity or Link cannot be modified');
    const rule=(descriptor.catalog.link_rulesets??[]).find(item=>
      item.id===property.ruleset_ref&&item.property_type_ref==='link');
    editableCanonicalLink(property,rule);
    if(WorkspaceSources.acceptedSourceRevision(descriptor.source.id)
      !==descriptor.source_revision)
      throw Error('Accepted CW source revision changed; reload before editing');
    if(action.value==='delete'){
      const payload=await commitCanonicalLinkDelete({
        source_id:descriptor.source.id,
        expected_revision:descriptor.source_revision,
        owner_entity_ref:descriptor.entity_ref,property_ref:property.id,
      });
      replaceProjection(descriptor.source.id,payload,
        'cw_link_deleted:'+descriptor.entity_ref+':'+property.id);
      status('Canonical Link deleted: '+descriptor.entity_ref+'/'+property.id);
      return;
    }
    let plan;
    if(action.value==='metadata'){
      const metadata=parseJsonObject(meta,'Link properties metadata');
      if(!isRulesetContext(descriptor.source.ruleset_context)
        &&mentionsLogic(metadata))
        throw Error('#LOGIC Link metadata requires CW Ruleset context');
      plan=prepareCanonicalLinkMetadataEdit({property,rule,properties:metadata});
    }else if(['parent_ref','child_ref'].includes(action.value)){
      const replacement=await resolveLinkEndpoint(descriptor,endpoint);
      if(!isRulesetContext(descriptor.source.ruleset_context)
        &&isLogicEntityRef(replacement.entity_ref))
        throw Error('#LOGIC Link rewire requires CW Ruleset context');
      plan=prepareCanonicalLinkEndpointEdit({
        property,rule,owner_entity_ref:descriptor.entity_ref,
        slot:action.value,endpoint:replacement,
      });
    }else throw Error('Unknown canonical Link management action');
    if(plan.unchanged){
      status('Canonical Link unchanged');return;
    }
    const payload=await commitCanonicalLinkValue({
      source_id:descriptor.source.id,
      expected_revision:descriptor.source_revision,
      owner_entity_ref:descriptor.entity_ref,
      property_ref:property.id,value:plan.value,
    });
    replaceProjection(descriptor.source.id,payload,
      'cw_link_mutated:'+descriptor.entity_ref+':'+property.id);
    status('Canonical Link updated: '+descriptor.entity_ref+'/'+property.id);
  });
}
async function selectedCanonicalOwners(){
  const refs=new Set();
  let sourceId=null;
  for(const projectionId of state.selectedProjectionIds){
    const context=WorkspaceSources.projectionContextForRenderId(projectionId);
    const ref=context?.node?.canonical_ref;
    const nextSource=context?.instance?.source_id;
    if(typeof ref!=='string'||!ref||typeof nextSource!=='string'
      ||!nextSource)continue;
    if(sourceId&&sourceId!==nextSource)
      throw Error('Batch Property selection crosses canonical CW sources');
    sourceId=nextSource;
    refs.add(ref);
  }
  if(!sourceId||refs.size<2)
    throw Error('Select at least two canonical Entity owners in one CW source');
  const source=sourceDescriptor(sourceId);
  if(!source||source.read_only)
    throw Error('Selected CW source is unavailable for authoring');
  if(!isRulesetContext(source.ruleset_context)
    &&[...refs].some(isLogicEntityRef))
    throw Error('#LOGIC batch authoring requires CW Ruleset context');
  const revision=WorkspaceSources.acceptedSourceRevision(sourceId);
  if(typeof revision!=='string'||!/^[a-f0-9]{64}$/.test(revision))
    throw Error('Accepted CW revision unavailable for batch Property');
  const entities=await Promise.all([...refs].sort().map(async entity_ref=>{
    const payload=await fetchJson('/api/cw/entity',{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({source_id:sourceId,entity_ref}),
    });
    if(payload.source_revision!==revision
      ||payload.entity?.id!==entity_ref)
      throw Error('Canonical Entity snapshot changed during batch read');
    const visible=displayDocument({entities:[payload.entity]},
      source.ruleset_context).entities;
    if(visible.length!==1)
      throw Error('Selected Entity is outside current CW Ruleset context');
    return visible[0];
  }));
  if(WorkspaceSources.acceptedSourceRevision(sourceId)!==revision)
    throw Error('CW changed during batch Property selection; reload');
  return {source,source_id:sourceId,revision,entities};
}
async function openBatchProperty(){
  let selected;
  try{selected=await selectedCanonicalOwners();}
  catch(error){status('Batch Property: '+error.message);return;}
  const choices=availableCanonicalPropertyBatchChoices(selected.entities);
  if(!choices.length){
    status('Selected Entities have no compatible editable owner-local Property');
    return;
  }
  const property=selectInput(choices,item=>item.property_ref,
    item=>item.property_ref+' · '+item.property_type_ref+
      ' · '+item.ruleset_ref);
  const value=document.createElement('textarea');
  value.rows=10;
  value.spellcheck=false;
  value.placeholder='Explicit JSON value required; no implicit copy';
  dialog('Batch canonical Property · '+selected.entities.length+' Entities',[
    SDOM.h('div',{className:'muted',text:
      'One exact Property id per Entity; one atomic revision-checked mutation.'}),
    field('Common owner-local Property',property),
    field('Replacement value JSON',value),
  ],async()=>{
    if(!value.value.trim())throw Error('Explicit replacement JSON required');
    const replacement=JSON.parse(value.value);
    if(!isRulesetContext(selected.source.ruleset_context)
      &&mentionsLogic(replacement))
      throw Error('#LOGIC batch values require CW Ruleset context');
    // Re-read exact canonical entities so the property inventory cannot drift
    // while the dialog is open. Revision also gates the atomic server write.
    const fresh=await selectedCanonicalOwners();
    if(fresh.source_id!==selected.source_id
      ||fresh.revision!==selected.revision
      ||JSON.stringify(fresh.entities.map(e=>e.id))
        !==JSON.stringify(selected.entities.map(e=>e.id)))
      throw Error('Batch selection or CW revision changed; reopen dialog');
    const draft=prepareCanonicalPropertyBatch({
      entities:fresh.entities,property_ref:property.value,
      value:replacement,
    });
    if(draft.unchanged){
      status('Every selected Property already has this value');return;
    }
    const payload=await commitCwOperation('mutate',{
      source_id:fresh.source_id,expected_revision:fresh.revision,
      mutations:draft.mutations,
    });
    replaceProjection(fresh.source_id,payload,'cw_property_batch');
    status('Updated '+draft.mutations.length+
      ' canonical Properties in one transaction');
  });
}
async function openDeleteProperty() {
  let descriptor;
  try { descriptor = await fetchActiveEntity(); } catch (error) { status(error.message); return; }
  const properties = Array.isArray(descriptor.entity.properties) ? descriptor.entity.properties : [];
  if (!properties.length) { status(`${descriptor.entity_ref} has no Properties`); return; }
  const select = selectInput(properties, property => property.id, property => `${property.id} · ${property.property_type_ref || '?'}`);
  dialog('Delete CW Property', [
    SDOM.h('div', { className: 'muted', text: `Owner: ${descriptor.entity_ref}` }), field('Property', select),
    SDOM.h('small', { className: 'muted', text: 'Deletion is accepted only if the complete CW package still validates. Dangling references are rejected transactionally.' }),
  ], async () => {
    const propertyId = select.value;
    const current=properties.find(item=>item.id===propertyId);
    const request={
      source_id:descriptor.source.id,
      owner_entity_ref:descriptor.entity_ref,
      expected_revision:descriptor.source_revision,
      property_ref:propertyId,
    };
    // A Link is always deleted through the same exact Link operation,
    // even when invoked from the generic Property menu.
    const payload=current?.property_type_ref==='link'
      ?await commitCanonicalLinkDelete(request)
      :await commitCwOperation('delete_property',{
        source_id:request.source_id,
        owner_entity_ref:request.owner_entity_ref,
        expected_revision:request.expected_revision,
        property_id:request.property_ref,
      });
    replaceProjection(descriptor.source.id, payload, `cw_property_deleted:${descriptor.entity_ref}:${propertyId}`);
    status(`CW Property deleted: ${descriptor.entity_ref} / ${propertyId}`);
  });
}
function openDeleteEntity() {
  let descriptor;
  try { descriptor = activeCanonicalEntity(); } catch (error) { status(error.message); return; }
  dialog('Delete CW Entity', [
    SDOM.h('strong', { text: descriptor.entity_ref }),
    SDOM.h('small', { className: 'muted', text: 'Deletion is transactional. If another canonical relation still references this Entity, the package is rejected and remains unchanged.' }),
  ], async () => {
    const payload=await commitCwOperation('delete_entity',{
      source_id:descriptor.source.id,
      expected_revision:descriptor.source_revision,
      entity_ref:descriptor.entity_ref,
    });
    replaceProjection(descriptor.source.id, payload, `cw_entity_deleted:${descriptor.entity_ref}`);
    state.selectedProjectionIds.clear(); state.activeProjectionId = null; state.activeProjectionInstanceId = null;
    status(`CW Entity deleted: ${descriptor.entity_ref}`);
  });
}
async function reloadActiveSource() {
  const sourceId = activeContext()?.instance?.source_id;
  if (!sourceId) throw new Error('Select a mounted CW source to reload');
  // A concurrent local commit can finish while this GET is in flight.
  // Such a stale GET must not replace the newer local accepted projection.
  const beforeRevision = WorkspaceSources.acceptedSourceRevision(sourceId);
  const payload = await fetchJson('/api/cw/representation?source_id='+
    encodeURIComponent(sourceId), { cache: 'no-store' });
  if (!payload.projection?.source_revision
    || !payload.projection?.authoring_catalog)
    throw new Error('Accepted CW projection snapshot is incomplete');
  if(WorkspaceSources.acceptedSourceRevision(sourceId)!==beforeRevision)
    throw new Error('CW changed during Reload; retry to avoid stale projection');
  // Read-only recovery from a conflict: keep projection instances, discard
  // selection referring to a potentially replaced canonical Entity.
  WorkspaceSources.replaceProjectionModel(sourceId, payload.projection);
  state.selectedProjectionIds.clear();
  state.selectedProjectionPositions.clear();
  state.activeProjectionId = null;
  state.activeProjectionInstanceId = null;
  StructureRenderBatch.invalidate(`cw_reload:${sourceId}`);
  status(`CW reloaded from accepted package: ${sourceId}`);
}
async function exportActiveSource() {
  let source; try { source = activeSource(); } catch (error) { status(error.message); return; }
  const response = await fetch('/api/cw/export', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source_id: source.id,
      expected_revision: WorkspaceSources.acceptedSourceRevision(source.id),
      filename: `${source.name || 'CW'}.cwpkg` }),
  });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try { message = (await response.json()).error || message; } catch (_) { /* binary/error fallback */ }
    throw new Error(message);
  }
  const blob = await response.blob(); const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${source.name || 'CW'}.cwpkg`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
  } finally { URL.revokeObjectURL(url); }
  status(`CW exported: ${source.name || source.id}`);
}
function reportAction(type, action) {
  return () => Promise.resolve(action()).catch(error => { reportStructureError(error, { type }); status(`${type}: ${error.message}`); });
}
function canonicalActionContext(){
  const current=activeContext();
  const sourceId=current?.instance?.source_id;
  const source=sourceId?sourceDescriptor(sourceId):null;
  const catalog=current?.model?.authoring_catalog??{};
  const ids=new Set();
  for(const projectionId of state.selectedProjectionIds){
    const projected=WorkspaceSources.projectionContextForRenderId(projectionId);
    if(projected?.instance?.source_id===sourceId
      &&typeof projected.node?.canonical_ref==='string')
      ids.add(projected.node.canonical_ref);
  }
  const handlers={
    'entity.create':openCreateEntity,'entity.delete':openDeleteEntity,
    'property.create':openCreateProperty,'property.batch':openBatchProperty,
    'property.delete':openDeleteProperty,'link.create':openCreateLink,
    'link.batch':openBatchLink,'link.manage':openManageLink,
    'source.reload':reloadActiveSource,'source.export':exportActiveSource,
  };
  return {source_id:sourceId,read_only:source?.read_only===true,
    accepted_revision:/^[a-f0-9]{64}$/.test(
      WorkspaceSources.acceptedSourceRevision(sourceId)??''),
    busy:CWLinkBatchGesture.state.committing===true,
    selection_count:ids.size,handlers,capabilities:{
      nodeTypes:!!catalog.node_types?.length,
      entity:ids.size===1&&!!current?.node?.canonical_ref,
      propertyOwner:ids.size===1&&!!current?.node?.canonical_ref
        &&(catalog.property_rulesets??[]).some(r=>r.property_type_ref!=='link'),
      links:ids.size===1&&!!catalog.link_rulesets?.length,
      linkBatch:ids.size>0&&availableCanonicalLinkBatchRules(catalog).length>0,
      linkOwner:ids.size===1&&!!current?.node?.canonical_ref,
    }};
}
function refreshActions(select){
  select.replaceChildren(new Option('Actions',''));
  let previous=null,group=null;
  for(const action of canonicalActions(canonicalActionContext())){
    if(action.group!==previous){
      group=document.createElement('optgroup');group.label=action.group;
      select.append(group);previous=action.group;
    }
    group.append(new Option(action.label,action.id));
  }
  select.value='';
}
function installUi() {
  const toolbar = $('#toolbar'); if (!toolbar || document.querySelector('#cwCreateEntity')) return;
  const actions=document.createElement('select');
  actions.id='cwActions';actions.setAttribute('aria-label','Canonical CW actions');
  const createEntity = SDOM.button('+ Entity', { id: 'cwCreateEntity', title: 'Create canonical CW Entity in active source' });
  const createProperty = SDOM.button('+ Property', { id: 'cwCreateProperty', title: 'Create canonical CW Property in selected Entity' });
  const createEvent = SDOM.button('+ Event', { id: 'cwCreateEvent', title: 'Create canonical CW Event Property in selected Entity' });
  const createLink = SDOM.button('+ Link', { id: 'cwCreateLink', title: 'Create canonical CW Link from direct projection sockets' });
  const batchLink=SDOM.button('Batch Link',{
    id:'cwBatchLink',title:'Create canonical Links for selected child Entities',
  });
  const manageLink=SDOM.button('Manage Link',{
    id:'cwManageLink',title:'Edit, rewire or delete an exact canonical Link Property',
  });
  const batchProperty=SDOM.button('Batch Property',{
    id:'cwBatchProperty',
    title:'Set one compatible owner-local Property on selected canonical Entities',
  });
  const deleteProperty = SDOM.button('Delete Property', { id: 'cwDeleteProperty', title: 'Delete canonical CW Property from selected Entity' });
  const deleteEntity = SDOM.button('Delete Entity', { id: 'cwDeleteEntity', title: 'Delete selected canonical CW Entity' });
  const exportCw = SDOM.button('Export CW', { id: 'exportCw', title: 'Export accepted canonical CW package (.cwpkg)' });
  const reloadCw = SDOM.button('Reload CW', { id: 'reloadCw', title: 'Reload accepted CW source without modifying it' });
  toolbar.append(actions,createEntity,createProperty,createEvent,createLink,
    batchLink,batchProperty,manageLink,deleteProperty,
    deleteEntity,reloadCw,exportCw);
  actions.addEventListener('pointerdown',()=>refreshActions(actions));
  actions.addEventListener('focus',()=>refreshActions(actions));
  actions.addEventListener('change',()=>{
    const id=actions.value;actions.value='';
    if(id)void dispatchCanonicalAction(id,canonicalActionContext())
      .catch(error=>{reportStructureError(error,{type:'cw_action'});
        status('CW action: '+error.message);});
  });
  refreshActions(actions);
  createEntity.onclick = openCreateEntity;
  createProperty.onclick = reportAction('cw_authoring', openCreateProperty);
  createEvent.onclick = reportAction('cw_authoring', openCreateEvent);
  createLink.onclick = reportAction('cw_authoring', openCreateLink);
  batchLink.onclick=reportAction('cw_link_batch',openBatchLink);
  batchProperty.onclick=reportAction('cw_property_batch',openBatchProperty);
  manageLink.onclick=reportAction('cw_link_manage',openManageLink);
  deleteProperty.onclick = reportAction('cw_authoring', openDeleteProperty);
  deleteEntity.onclick = openDeleteEntity;
  reloadCw.onclick = reportAction('cw_reload', reloadActiveSource);
  exportCw.onclick = reportAction('cw_export', exportActiveSource);
}
window.addEventListener('load', installUi, { once: true });

export const CWAuthoring = Object.freeze({
  authoringContext, activeSource, activeCanonicalEntity,
  openCreateEntity, openCreateProperty, openCreateEvent, openCreateLink, openBatchLink,
  openManageLink,openBatchProperty,openDeleteProperty, openDeleteEntity,
  reloadActiveSource, exportActiveSource,
});
