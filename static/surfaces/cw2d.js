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
