// Structure bootstrap is intentionally dependency-free at evaluation time.
// A broken ES module import must report its real error instead of leaving
// the GUI completely blank before the surface host can catch exceptions.
function showStartupFailure(error){
  const message=error?.stack??error?.message??String(error);
  console.error('[Structure startup]',error);
  document.body.replaceChildren();
  const main=document.createElement('main');
  Object.assign(main.style,{
    boxSizing:'border-box',minHeight:'100vh',padding:'clamp(20px,4vw,48px)',
    background:'#10141b',color:'#e8edf5',font:'15px/1.5 system-ui,sans-serif',
  });
  const heading=document.createElement('h1');
  heading.textContent='Structure startup failed';
  const help=document.createElement('p');
  help.textContent='The application did not finish loading. Copy the diagnostic below and include it in the issue report.';
  const diagnostic=document.createElement('pre');
  diagnostic.textContent=String(message);
  Object.assign(diagnostic.style,{
    overflow:'auto',whiteSpace:'pre-wrap',overflowWrap:'anywhere',
    padding:'16px',border:'1px solid #5b6678',borderRadius:'8px',
    background:'#1b2330',
  });
  const copy=document.createElement('button');
  copy.textContent='Copy diagnostic';
  copy.type='button';
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(String(message));
      copy.textContent='Copied';
    }catch{copy.textContent='Select the diagnostic text to copy';}
  });
  main.append(heading,help,diagnostic,copy);
  document.body.append(main);
}
async function startStructure(){
  try{
    // Dynamic imports let us catch syntax, missing-file and missing-export
    // failures in any transitive module, not just surface activation failures.
    const [{SurfaceHost},{CwCompositionSurface}]=await Promise.all([
      import('./surfaces/surface_host.js'),
      import('./surfaces/cw_composition.js'),
    ]);
    SurfaceHost.register(CwCompositionSurface);
    await SurfaceHost.activate('cw-composition');
  }catch(error){showStartupFailure(error);}
}
if(document.readyState==='complete')void startStructure();
else window.addEventListener('load',()=>void startStructure(),{once:true});
