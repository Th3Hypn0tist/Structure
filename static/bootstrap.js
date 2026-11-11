// Structure surface bootstrap: CW is canonical, WebSVG is 2D presentation.
import { SurfaceHost } from './surfaces/surface_host.js';
import { Cw2dSurface } from './surfaces/cw2d.js';
import { Cw3dSurface } from './surfaces/cw3d.js';

SurfaceHost.register(Cw2dSurface);
SurfaceHost.register(Cw3dSurface);

// Surfaces remain independent: this host passes only the shared canonical
// source reference between the CW2D and CW3D projection consumers.
function createSurfaceSwitch(){
  const container=document.createElement('nav');
  container.setAttribute('aria-label','Structure surface');
  Object.assign(container.style,{
    position:'fixed',right:'12px',top:'12px',zIndex:'99999',
    display:'flex',gap:'6px',background:'#111d2c',
    padding:'6px',border:'1px solid #3a516c',borderRadius:'6px',
  });
  const button=(label,onClick)=>{
    const item=document.createElement('button');
    item.type='button';item.textContent=label;
    Object.assign(item.style,{color:'#e4effb',background:'#23405c',
      border:'1px solid #496786',borderRadius:'4px',
      padding:'5px 12px',cursor:'pointer'});
    item.addEventListener('click',()=>{
      void Promise.resolve().then(onClick).then(()=>sync()).catch(error=>{
        window.dispatchEvent(new CustomEvent('structure:error',{
          detail:{context:'cw_surface_switch',
            message:error.message??String(error)},
        }));
      });
    });
    return item;
  };
  const two=button('2D',async()=>{
    const handoff=SurfaceHost.active()==='cw3d'
      ?await Cw3dSurface.capture():null;
    await SurfaceHost.activate('cw2d',{
      refresh:true,
      projection:handoff?.source_id===Cw2dSurface.editor()?.source?.id
        ?handoff.projection:null,
    });
  });
  const three=button('3D',async()=>{
    const editor=Cw2dSurface.editor();
    if(!editor?.source?.id)
      throw Error('Open a canonical CW package in 2D first');
    if(editor.isCommitting)
      throw Error('Finish the current canonical CW transaction before switching surfaces');
    const active=editor.projections.active(editor.source.id);
    await SurfaceHost.activate('cw3d',{
      source_id:editor.source.id,source_name:editor.source.name,
      ruleset_context:editor.rulesetContext,
      // Presentation-only state. 3D independently projects the same source;
      // no second canonical CW object crosses this boundary.
      projection:{
        focus_ref:editor.focus,
        topology_ref:editor.workingTopology,
        generation_depth:editor.focusView().generations??null,
        hidden_link_types:{...(active?.hiddenLinkTypes??{})},
        events_visible:editor.eventsVisible!==false,
        structure_tree_visible:editor.structureTreeVisible!==false,
        vertical_sort:editor.verticalSort??'structure_tree',
      },
    });
  });
  container.append(two,three);
  document.body.append(container);
  const sync=()=>{
    const active=SurfaceHost.active();
    two.setAttribute('aria-pressed',String(active==='cw2d'));
    three.setAttribute('aria-pressed',String(active==='cw3d'));
  };
  window.addEventListener('structure:cw3d:status',event=>{
    if(event.detail?.ok!==true){
      window.dispatchEvent(new CustomEvent('structure:error',{
        detail:{context:'cw3d_source_mount',
          message:event.detail?.message??'3D CW source mount failed'},
      }));
    }
  });
  sync();
}

window.addEventListener('load', async () => {
  try {
    await SurfaceHost.activate('cw2d');
    createSurfaceSwitch();
  } catch (error) {
    document.body.textContent = `Structure startup failed: ${error?.message ?? error}`;
    throw error;
  }
}, { once: true });

export { SurfaceHost };
