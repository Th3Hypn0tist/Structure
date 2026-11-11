// Structure CW-first surface. No SSVG editor, document, state or runtime.
import { StructureCwEditor } from '../cw/editor2d.js';

let editor = null;
let root = null;
let style = null;
async function mount() {
  if (root) return;
  style = document.createElement('link');
  style.rel = 'stylesheet';style.href = '/static/cw/editor2d.css';
  document.head.append(style);
  root = document.createElement('main');
  root.id='surface-cw2d';
  root.hidden=true;
  document.body.append(root);
  editor = new StructureCwEditor(root);
  editor.onError=(error,context)=>{
    window.dispatchEvent(new CustomEvent('structure:error',{
      detail:{context,message:error?.message||String(error)},
    }));
  };
  await editor.restoreLastSource();
}
async function activate(context=null){
  if(root)root.hidden=false;
  if(context?.refresh!==true||!editor?.source?.id)return;
  const sourceId=editor.source.id;
  const query=encodeURIComponent(sourceId);
  const endpoints=[
    '/api/cw/document?source_id='+query,
    '/api/cw/representation?source_id='+query,
    '/api/cw/authoring/catalog?source_id='+query,
  ];
  const results=await Promise.all(endpoints.map(async url=>{
    const response=await fetch(url,{cache:'no-store'});
    const body=await response.json();
    if(!response.ok||body.ok!==true)
      throw Error(body.error??'CW source refresh failed');
    return body;
  }));
  const [document,representation,catalog]=results;
  if(editor.source?.id!==sourceId)return;
  if(JSON.stringify(document.document)!==JSON.stringify(editor.cw)){
    // Another surface may have authored the canonical CW. Never retain
    // undo snapshots that could overwrite those external accepted changes.
    editor.undoStack=[];editor.redoStack=[];
    editor.flowSimulation=null;
  }
  editor.loadCw(document.document,editor.source,{
    focus:editor.focus,page:editor.page,catalog:catalog.catalog,
    topology:editor.workingTopology,projection:editor.projectionType,
    projectionModel:representation.projection,
  });
  // Only presentation state crosses the reverse surface boundary. The
  // canonical source was independently reloaded and remains authoritative.
  const view=context?.projection;
  if(view&&typeof view==='object'&&!Array.isArray(view)){
    const topology=view.topology_ref;
    const known=topology==='structure_tree'
      ||(typeof topology==='string'&&topology.startsWith('link:')
        &&editor.links().some(link=>
          link.link_type_ref===topology.slice(5)));
    if(known)editor.selectWorkingTopology(topology);
    const focus=view.focus_ref;
    if(typeof focus==='string'&&editor.navigation?.byRef.has(focus))
      editor.navigate(focus);
    const depth=view.generation_depth;
    if(Number.isInteger(depth)&&depth>=0&&depth<=8
      &&editor.workingTopology!=='model')
      editor.focusView().generations=depth;
    const hidden=view.hidden_link_types;
    if(hidden&&typeof hidden==='object'&&!Array.isArray(hidden)
      &&Object.values(hidden).every(value=>value===true))
      editor.hiddenLinkTypes={...hidden};
    if(typeof view.events_visible==='boolean')
      editor.eventsVisible=view.events_visible;
    if(typeof view.structure_tree_visible==='boolean')
      editor.structureTreeVisible=view.structure_tree_visible;
    if(typeof view.vertical_sort==='string'&&view.vertical_sort)
      editor.verticalSort=view.vertical_sort;
    editor.saveActiveSource();editor.render();
  }
}
async function deactivate(){if(root)root.hidden=true;}
async function unmount(){
  root?.remove();style?.remove();
  root=null;style=null;editor=null;
}
export const Cw2dSurface=Object.freeze({
  id:'cw2d',label:'CW 2D',hidden:false,
  mount,activate,deactivate,unmount,editor:()=>editor,
});
