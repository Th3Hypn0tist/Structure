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
async function activate() {if(root)root.hidden=false;}
async function deactivate(){if(root)root.hidden=true;}
async function unmount(){
  root?.remove();style?.remove();
  root=null;style=null;editor=null;
}
export const Cw2dSurface=Object.freeze({
  id:'cw2d',label:'CW 2D',hidden:false,
  mount,activate,deactivate,unmount,editor:()=>editor,
});
