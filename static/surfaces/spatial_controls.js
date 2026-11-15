// One Structure spatial control surface. Both 2D and 3D projection
// instances are operated within the same S3D scene and canonical CW source.
// This UI only changes projection/session state via CW3D's command boundary.
export function createSpatialControls({read,execute,onError}){
  const root=document.createElement('div');
  root.className='structure-spatial-controls';
  root.setAttribute('aria-label','Structure spatial projection controls');
  let snapshot=null,busy=false;
  const elements=new Map();
  const line=(kind='div')=>{
    const element=document.createElement(kind);
    element.className='structure-spatial-controls-row';
    root.append(element);return element;
  };
  const first=line(),second=line();
  const label=(target,text,element)=>{
    const wrapper=document.createElement('label');
    wrapper.className='structure-spatial-control';
    const caption=document.createElement('span');
    caption.textContent=text;wrapper.append(caption,element);target.append(wrapper);
    return element;
  };
  const button=(target,id,text,command,args)=>{
    const element=document.createElement('button');
    element.type='button';element.textContent=text;
    element.dataset.control=id;target.append(element);
    elements.set(id,element);
    element.addEventListener('click',()=>{
      const params=typeof args==='function'?args():args??{};
      void invoke(command,params);
    });
    return element;
  };
  const select=(target,id,text,command,args)=>{
    const element=document.createElement('select');
    element.dataset.control=id;elements.set(id,element);
    label(target,text,element);
    element.addEventListener('change',()=>{
      const value=element.value;
      void invoke(command,typeof args==='function'?args(value):{[id]:value});
    });
    return element;
  };
  const current=()=>snapshot?.instances?.find(i=>
    i.id===snapshot.active_instance_id)??null;
  const options=(node,rows,value)=>{
    node.replaceChildren();
    for(const row of rows){
      const option=document.createElement('option');
      option.value=row.id;option.textContent=row.label??row.id;
      node.append(option);
    }
    if(rows.some(row=>row.id===value))node.value=value;
  };
  // Canonical authoring is handled by Structure's shared CW editor and
  // server-accepted mutation pipeline, never by the S3D presentation layer.
  const actions=button(first,'canonicalActions','CW Actions',null);
  actions.addEventListener('click',()=>{
    const rect=actions.getBoundingClientRect();
    root.dispatchEvent(new CustomEvent('structure:canonical-actions',{
      detail:{position:{x:rect.left,y:rect.bottom}},
    }));
  });
  const projection=select(first,'instance','Projection','select',
    value=>({instance_id:value}));
  button(first,'create','+ Projection','create',
    ()=>({dimensionality:current()?.dimensionality??'2d'}));
  button(first,'remove','Remove','remove',()=>({instance_id:current()?.id}));
  button(first,'visible','Hide','visible',
    ()=>({instance_id:current()?.id,visible:current()?.visible===false}));
  button(first,'equal','== Selected','collapse_equal',
    ()=>({instance_id:current()?.id,enabled:current()?.display?.collapse_equal!==true}));
  button(first,'equalAll','== All visible','collapse_all',
    ()=>({enabled:!snapshot?.instances?.filter(x=>x.visible)
      .every(x=>x.display?.collapse_equal===true)}));
  const hierarchy=select(first,'hierarchy','Hierarchy','hierarchy',
    value=>({instance_id:current()?.id,hierarchy_ref:value}));
  const topology=select(first,'topology','Topology','topology',
    value=>({instance_id:current()?.id,topology_ref:value}));
  const sort=select(first,'sort','Vertical Sort','sort',
    value=>({instance_id:current()?.id,sort:value}));
  const dimension=select(second,'dimensionality','Display','dimension',
    value=>({instance_id:current()?.id,dimensionality:value}));
  const layout=select(second,'view_mode','Layout','layout',
    value=>({instance_id:current()?.id,view_mode:value}));
  const depth=select(second,'depth','Generations','depth',
    value=>({instance_id:current()?.id,depth:value==='all'?'all':Number(value)}));
  for(const direction of ['left','up','down','right']){
    const icon={left:'←',up:'↑',down:'↓',right:'→'}[direction];
    button(second,'navigate-'+direction,icon,'navigate',
      ()=>({instance_id:current()?.id,direction}));
  }
  button(second,'links','Links: ON','links',
    ()=>({instance_id:current()?.id,
      visible:Object.values(current()?.display?.hidden_link_types??{})
        .some(Boolean)}));
  button(second,'events','Events: ON','events',
    ()=>({instance_id:current()?.id,
      visible:current()?.display?.events_visible===false}));
  button(second,'tree','Tree: ON','structure_tree',
    ()=>({instance_id:current()?.id,
      visible:current()?.display?.structure_tree_visible===false}));
  button(second,'fit','Fit','fit');
  button(second,'center','Center','center');
  button(second,'layoutSettings','Layout settings',null);
  button(second,'resetLayout','Reset Layout',null);
  const presets=new Map();
  const STORAGE='structure.spatial.presets.v1';
  try{
    const loaded=JSON.parse(localStorage.getItem(STORAGE)||'[]');
    if(Array.isArray(loaded))for(const p of loaded){
      if(typeof p?.name==='string'&&p.name&&p.settings)
        presets.set(p.name,p.settings);
    }
  }catch{}
  const presetSelect=document.createElement('select');
  label(second,'Presets',presetSelect);
  const save=button(second,'savePreset','Save preset',null);
  const apply=button(second,'applyPreset','Apply preset',null);
  const repopulate=()=>{
    options(presetSelect,[{id:'',label:'Select preset'},
      ...[...presets.keys()].map(name=>({id:name,label:name}))],'');
  };
  repopulate();
  function persistPresets(){
    try{localStorage.setItem(STORAGE,JSON.stringify([...presets]
      .map(([name,settings])=>({name,settings}))))}catch{}
  }
  // Layout placement is view state only; never a second canonical writer.
  elements.get('layoutSettings').onclick=()=>{
    const selected=current();if(!selected)return;
    const original=selected.transform;
    const parse=(label,values,positive=false)=>{
      const raw=window.prompt(label,values.join(', '));
      if(raw==null)return null;
      const parts=raw.split(',').map(x=>Number(x.trim()));
      if(parts.length!==3||parts.some(x=>!Number.isFinite(x))
        ||(positive&&parts.some(x=>x<=0)))
        throw Error(label+' requires three finite '+(positive?'positive ':'')+'numbers');
      return parts;
    };
    void (async()=>{
      const position=parse('Projection position [x, y, z]',original.position);
      if(!position)return;
      const rotation=parse('Projection rotation [x, y, z] degrees',
        original.rotation_deg);
      if(!rotation)return;
      const scale=parse('Projection scale [x, y, z]',original.scale,true);
      if(!scale)return;
      const id=selected.id;
      await execute('transform',{instance_id:id,position});
      await execute('rotation',{instance_id:id,rotation_deg:rotation});
      await execute('scale',{instance_id:id,scale});
      await refresh();
    })().catch(error=>{onError(error,'spatial_layout_settings');void refresh();});
  };
  elements.get('resetLayout').onclick=()=>{
    const selected=current();if(!selected)return;
    if(!window.confirm('Reset authored positions of this Projection? '+
      'Canonical CW data will not change.'))return;
    void invoke('reset_layout',{instance_id:selected.id});
  };
  // These buttons deliberately do not invoke another canonical writer.
  save.onclick=()=>{
    const selected=current();if(!selected)return;
    const name=window.prompt('Projection preset name');
    if(!name?.trim())return;
    presets.set(name.trim(),{
      dimensionality:selected.dimensionality,view_mode:selected.view_mode,
      hierarchy_ref:selected.hierarchy_ref,topology_ref:selected.topology_ref,
      depth:selected.depth,sort:selected.display?.vertical_sort??'structure_tree',
      transform:structuredClone(selected.transform),
    });
    persistPresets();repopulate();presetSelect.value=name.trim();
  };
  apply.onclick=async()=>{
    const preset=presets.get(presetSelect.value);
    if(!preset||!current())return;
    const id=current().id;
    try{
      for(const [command,args] of [
        ['dimension',{dimensionality:preset.dimensionality}],
        ['topology',{topology_ref:preset.topology_ref}],
        ...(preset.topology_ref==='structure_tree'
          ?[['hierarchy',{hierarchy_ref:preset.hierarchy_ref}]]:[]),
        ['layout',{view_mode:preset.view_mode}],
        ...(preset.topology_ref==='all_entities'?[]
          :[['depth',{depth:preset.depth??'all'}]]),
        ['sort',{sort:preset.sort}],
        ...(preset.transform?.position
          ?[['transform',{position:preset.transform.position}]]:[]),
        ...(preset.transform?.rotation_deg
          ?[['rotation',{rotation_deg:preset.transform.rotation_deg}]]:[]),
        ...(preset.transform?.scale
          ?[['scale',{scale:preset.transform.scale}]]:[]),
      ])await execute(command,{instance_id:id,...args});
      await refresh();
    }catch(error){onError(error,'spatial_preset');await refresh();}
  };
  const info=document.createElement('span');
  info.className='structure-spatial-summary';first.append(info);
  const refresh=async()=>{
    try{
      snapshot=await read();
      if(!snapshot)return;
      const selected=current();
      const instances=snapshot.instances??[];
      options(projection,instances.map((item,index)=>({
        id:item.id,label:'Projection '+(index+1)+' · '+item.dimensionality.toUpperCase()+
          ' · '+(item.node_count??0)+' nodes'+(item.visible?'':' (hidden)'),
      })),snapshot.active_instance_id);
      options(hierarchy,snapshot.hierarchy_options??[],selected?.hierarchy_ref);
      options(topology,[
        {id:'structure_tree',label:'StructureTree'},
        {id:'all_entities',label:'All Entities'},
        ...(snapshot.link_types??[]).map(id=>({id:'link:'+id,label:'Link: '+id})),
      ],selected?.topology_ref);
      options(sort,[
        {id:'structure_tree',label:'StructureTree'},
        {id:'events',label:'Events'},
        ...(snapshot.link_types??[]).map(id=>({id:'cw:'+id,label:'Link: '+id})),
      ],selected?.display?.vertical_sort??'structure_tree');
      const treeOnly=selected?.topology_ref==='structure_tree';
      options(dimension,treeOnly
        ?[{id:'3d',label:'3D · StructureTree'}]
        :[{id:'2d',label:'2D'},{id:'3d',label:'3D'}],
        treeOnly?'3d':selected?.dimensionality);
      dimension.disabled=treeOnly;
      dimension.title=treeOnly
        ?'StructureTree is always rendered in 3D'
        :'Choose 2D or 3D for this non-Tree topology';
      options(layout,snapshot.view_modes??[],selected?.view_mode);
      options(depth,[{id:'all',label:'All'},...Array.from({length:32},(_,n)=>({
        id:String(n+1),label:String(n+1),
      }))],selected?.depth==null?'all':String(selected.depth));
      depth.disabled=selected?.topology_ref==='all_entities';
      elements.get('remove').disabled=instances.length<=1;
      elements.get('visible').disabled=selected?.visible!==false
        &&instances.filter(item=>item.visible).length<=1;
      elements.get('visible').textContent=selected?.visible?'Hide':'Show';
      elements.get('equal').setAttribute('aria-pressed',
        String(selected?.display?.collapse_equal===true));
      elements.get('equalAll').disabled=instances.filter(item=>item.visible).length<2;
      elements.get('links').textContent=Object.values(
        selected?.display?.hidden_link_types??{}).some(Boolean)?'Links: OFF':'Links: ON';
      elements.get('events').textContent=
        selected?.display?.events_visible===false?'Events: OFF':'Events: ON';
      elements.get('tree').textContent=
        selected?.display?.structure_tree_visible===false?'Tree: OFF':'Tree: ON';
      info.textContent='Same CW · '+instances.length+' Projections · '+
        snapshot.source_entity_count+' source nodes · '+
        instances.filter(x=>x.visible).reduce((sum,x)=>sum+x.node_count,0)+
        ' projected nodes';
    }catch(e){onError(e,'spatial_controls_read');}
  };
  async function invoke(command,args){
    if(busy||!command)return;
    busy=true;
    try{
      snapshot=await execute(command,args);
      await refresh();
    }catch(error){onError(error,'spatial_control:'+command);await refresh();}
    finally{busy=false;}
  }
  return {root,refresh};
}
