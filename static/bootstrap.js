// Structure surface bootstrap. All renderers share one canonical CW source.
import {SurfaceHost} from './surfaces/surface_host.js';
import {CwCompositionSurface} from './surfaces/cw_composition.js';
SurfaceHost.register(CwCompositionSurface);

window.addEventListener('load',async()=>{
  try{
    await SurfaceHost.activate('cw-composition');
  }catch(error){
    document.body.textContent='Structure startup failed: '+
      (error?.message??String(error));
    throw error;
  }
},{once:true});

export {SurfaceHost};
