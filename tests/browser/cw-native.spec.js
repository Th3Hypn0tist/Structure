import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { createStoreZip } from '../../static/core/zip_store.js';

function fixturePackage() {
  const root=resolve('StartTemplate/Ultralight_CMS');
  const entries=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())walk(path);
      else if(item.isFile()&&item.name!=='README.md')
        entries.push({name:`Ultralight_CMS/${relative(root,path).split(sep).join('/')}`,
          data:readFileSync(path)});
    }
  }
  walk(root);return Buffer.from(createStoreZip(entries));
}

test('CW-native Open, MEMBERS, layout handles, canonical edit, Save (no SSVG runtime)',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#surface-cw2d')).toBeVisible();
  await expect(page.locator('#surface-ssvg')).toHaveCount(0);
  await expect(page.locator('.cw2d-layout-handle')).toHaveCount(0);
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  const root=page.locator('[data-entity-ref="#ABS:UltralightCMS"]');
  await expect(root).toBeVisible();
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const original=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    return {
      count:editor.cw.entities.length,
      viewCount:editor.layout.nodes.size,
      ids:[...editor.layout.nodes.keys()],
      sourceId:editor.source.id,
    };
  });
  expect(original.count).toBe(15);
  expect(original.ids).toContain('#ABS:UltralightCMS');
});

test('CW-native creates valid ABS MEMBERS and exports without derived model objects',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  await page.getByRole('button',{name:'+ General'}).click();
  const form=page.locator('webgui-context-menu');
  await expect(form).toHaveAttribute('open','');
  await form.locator('[data-context-field="name"]').fill('Native Dogfood');
  await form.getByRole('button',{name:'Create'}).click();
  await expect(page.locator('[data-entity-ref="#ABS:UltralightCMS:Native_Dogfood"]')).toBeVisible();
  const result=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const parent=e.cw.entities.find(x=>x.id==='#ABS:UltralightCMS');
    return {
      hasNew:e.cw.entities.some(x=>x.id==='#ABS:UltralightCMS:Native_Dogfood'),
      membership:parent.properties.find(x=>x.id==='MEMBERS').value.member_refs.includes('#ABS:UltralightCMS:Native_Dogfood'),
      hasLegacyGraph: 'links' in e.cw || 'items' in e.cw || 'frames' in e.cw,
    };
  });
  expect(result).toEqual({hasNew:true,membership:true,hasLegacyGraph:false});
  // Reload reads the mounted canonical source from /api/cw/document; it must
  // not restore an SSVG document snapshot or recreate node IDs.
  await page.reload();
  await expect(page.locator('[data-entity-ref="#ABS:UltralightCMS:Native_Dogfood"]')).toBeVisible();
  await expect(page.locator('#surface-ssvg')).toHaveCount(0);
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Save'}).click()]);
  expect(download.suggestedFilename()).toMatch(/\.cwpkg$/);
});

test('main anchor draws a dependency Link through mounted Ruleset and survives reload',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  const root='#ABS:UltralightCMS';
  const target='#FILE:index';
  const source=page.locator(`[data-anchor-type="main"][data-anchor-entity-ref="${root}"][data-anchor-side="right"]`);
  const destination=page.locator(`[data-entity-ref="${target}"] rect`);
  await expect(source).toBeVisible();
  await expect(destination).toBeVisible();
  const a=await source.boundingBox(),b=await destination.boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});
  await page.mouse.up();
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-choice-id="RULESET_LINK_DEPENDENCY"]').click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toBeVisible();
  const created=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return e.cw.entities.find(x=>x.id==='#ABS:UltralightCMS').properties.filter(p=>
      p.property_type_ref==='link' &&p.value?.link_type_ref==='dependency');
  });
  expect(created).toHaveLength(1);
  expect(created[0].ruleset_ref).toBe('RULESET_LINK_DEPENDENCY');
  expect(created[0].value.parent_ref).toBe(root);
  expect(created[0].value.child_ref).toBe(target);
  await page.getByRole('button',{name:'Undo'}).click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toHaveCount(0);
  await page.getByRole('button',{name:'Redo'}).click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toBeVisible();
  await page.getByRole('combobox',{name:'Hierarchy topology'}).selectOption('link:dependency');
  const topology=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    return {
      workingTopology:editor.workingTopology,
      visible:[...editor.layout.nodes.keys()],
      membershipLines:document.querySelectorAll('.cw2d-edge').length,
    };
  });
  expect(topology.workingTopology).toBe('link:dependency');
  expect(topology.visible).toEqual([root,target]);
  expect(topology.membershipLines).toBe(0);
  await page.reload();
  const restoredLink=page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]');
  await expect(restoredLink).toHaveCount(1);
  // A horizontal SVG path has a zero-height geometric bounding box, so
  // Playwright's toBeVisible() can report "hidden" despite a drawn stroke.
  expect(await restoredLink.evaluate(el=>el.getTotalLength())).toBeGreaterThan(50);
  expect(await restoredLink.evaluate(el=>getComputedStyle(el).stroke)).not.toBe('none');
});

test('Entity search and named view presets preserve canonical CW unchanged',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const snapshot=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  await page.locator('[data-cw-search]').fill('renderer');
  await page.locator('.cw2d-search-result').first().click();
  expect(await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    return [...Cw2dSurface.editor().selected];
  })).toContain('#FILE:renderer');

  await page.getByRole('button',{name:'bottom',exact:true}).click();
  await page.getByRole('button',{name:'Presets'}).click();
  const menu=page.locator('webgui-context-menu');
  await menu.getByRole('button',{name:'Save current view as preset'}).click();
  await menu.locator('[data-context-field="name"]').fill('Bottom layout');
  await menu.getByRole('button',{name:'Save'}).click();
  await page.getByRole('button',{name:'right',exact:true}).click();
  await page.getByRole('button',{name:'Presets'}).click();
  await menu.getByRole('button',{name:'Bottom layout'}).click();

  const state=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return {side:e.focusView().side,document:JSON.stringify(e.cw)};
  });
  expect(state.side).toBe('bottom');
  expect(state.document).toBe(snapshot);
});

test('six 2D WebSVG projections preserve canonical CW and use no SSVG',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const initial=await page.evaluate(async()=>{
    const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  const modes=['hierarchy','mindmap','flowchart','matrix','relational_schema','timeline'];
  const picker=page.getByRole('combobox',{name:'2D projection'});
  for(const mode of modes){
    await picker.selectOption(mode);
    const result=await page.evaluate(async()=>{
      const { Cw2dSurface }=await import('/static/surfaces/cw2d.js');
      const editor=Cw2dSurface.editor();
      return {
        projection:editor.projectionType,
        count:editor.layout?.nodes.size,
        allCanonical:[...editor.layout.nodes.keys()].every(ref=>editor.navigation.byRef.has(ref)),
        unchanged:JSON.stringify(editor.cw),
        legacyRuntime:document.querySelector('#surface-ssvg')!==null,
      };
    });
    expect(result.projection).toBe(mode);
    expect(result.count).toBeGreaterThan(1);
    expect(result.allCanonical).toBe(true);
    expect(result.unchanged).toBe(initial);
    expect(result.legacyRuntime).toBe(false);
  }
  await expect(page.locator('.cw2d-projection-notice')).toContainText(
    'No explicit temporal bindings');
  await picker.selectOption('relational_schema');
  await expect(page.locator('.cw2d-schema-row').first()).toBeAttached();
  await picker.selectOption('mindmap');
  await expect(page.locator('.cw2d-layout-handle')).toHaveCount(2);
  await page.reload();
  await expect(picker).toHaveValue('mindmap');
});

test('Multi Link creates two canonical dependencies in one undoable transaction',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const first=page.locator('[data-entity-ref="#FILE:index"] rect');
  const second=page.locator('[data-entity-ref="#FILE:style"] rect');
  await first.click();
  await second.click({modifiers:['Control']});
  await page.getByRole('button',{name:'Multi Link'}).click();
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-context-field="provider"]').fill('#ABS:UltralightCMS');
  await menu.getByRole('button',{name:'Create dependencies'}).click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toHaveCount(2);
  const values=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities
      .find(entity=>entity.id==='#ABS:UltralightCMS').properties
      .filter(p=>p.property_type_ref==='link'&&p.value.link_type_ref==='dependency')
      .map(p=>p.value.child_ref).sort();
  });
  expect(values).toEqual(['#FILE:index','#FILE:style']);
  await page.getByRole('button',{name:'Undo'}).click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toHaveCount(0);
  await page.getByRole('button',{name:'Redo'}).click();
  await expect(page.locator('.cw2d-link[data-canonical-property-ref^="LINK_DEPENDENCY_"]'))
    .toHaveCount(2);
});

test('MEMBERS reorder changes only focused #ABS without altering shared child membership',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  await page.locator('[data-entity-ref="#FILE:index"] rect').click();
  await page.getByRole('button',{name:'Move later'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    const main=editor.cw.entities.find(e=>e.id==='#ABS:UltralightCMS');
    return main.properties.find(p=>p.id==='MEMBERS').value.member_refs.indexOf('#FILE:index');
  })).toBe(3);
  const membership=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    const parent=id=>editor.cw.entities.find(e=>e.id===id)
      .properties.find(p=>p.id==='MEMBERS').value.member_refs;
    return {main:parent('#ABS:UltralightCMS'),nested:parent('#ABS:UltralightCMS:RenderPipeline')};
  });
  expect(membership.main.indexOf('#FILE:index')).toBe(
    membership.main.indexOf('#FILE:renderer')+1);
  expect(membership.nested.indexOf('#FILE:index')).toBe(0);
  await page.getByRole('button',{name:'Undo'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const p=Cw2dSurface.editor().cw.entities.find(e=>e.id==='#ABS:UltralightCMS')
      .properties.find(p=>p.id==='MEMBERS');
    return p.value.member_refs.indexOf('#FILE:index');
  })).toBe(2);
});

test('timeline date is explicit view binding and never rewrites canonical CW',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  await page.getByRole('combobox',{name:'2D projection'}).selectOption('timeline');
  await expect(page.locator('.cw2d-projection-notice'))
    .toContainText('No explicit temporal bindings');
  await page.locator('[data-entity-ref="#FILE:index"] rect').click();
  await page.getByRole('button',{name:'Set / clear date'}).click();
  const menu=page.locator('webgui-context-menu');
  await menu.locator('[data-context-field="when"]').fill('2026-11-09');
  await menu.getByRole('button',{name:'Set date'}).click();
  await expect(page.locator('.cw2d-timeline-legend')).toContainText('2026-11-09');
  const data=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    return {
      binding:editor.focusView().timeBindings?.['#FILE:index'],
      cw:JSON.stringify(editor.cw),
    };
  });
  expect(data.binding).toBe('2026-11-09');
  expect(data.cw).toBe(before);
  await page.reload();
  await expect(page.getByRole('combobox',{name:'2D projection'})).toHaveValue('timeline');
  await expect(page.locator('.cw2d-timeline-legend')).toContainText('2026-11-09');
});

test('FlowNode package without #ABS renders exact Flow and StateBind CW metadata',async({page})=>{
  const root=resolve('StartTemplate/FlowNode_CW_Import_Test_v1.3');
  const entries=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())walk(path);
      else if(item.isFile()&&!item.name.endsWith('.md')){
        entries.push({name:'FlowNode_CW_Import_Test_v1.3/'+
          relative(root,path).split(sep).join('/'),data:readFileSync(path)});
      }
    }
  }
  walk(root);
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'FlowNode_CW_Import_Test_v1.3.cwpkg',mimeType:'application/zip',
    buffer:Buffer.from(createStoreZip(entries)),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return {
      total:e.cw.entities.length,focus:e.focus,working:e.workingTopology,
      flowLinks:e.links().filter(l=>l.link_type_ref==='flow').length,
      stateBinds:e.links().filter(l=>l.link_type_ref==='state_bind').length,
      roles:e.cw.entities.filter(x=>x.metadata?.structure?.node_flow_type_ref).length,
      cw:JSON.stringify(e.cw),
    };
  });
  expect(before.total).toBeGreaterThan(40);
  expect(before.focus).toBe('#FILE:flowfixture:A01_start');
  expect(before.working).toBe('model');
  expect(before.flowLinks).toBeGreaterThan(20);
  expect(before.stateBinds).toBeGreaterThan(0);
  expect(before.roles).toBe(before.total);
  await page.getByRole('combobox',{name:'2D projection'}).selectOption('flowchart');
  await expect(page.locator('[data-entity-ref="#FILE:flowfixture:A01_start"]'))
    .toHaveAttribute('data-flow-profile','start');
  await expect(page.locator('[data-entity-ref="#FILE:flowfixture:A14_count"]'))
    .toHaveAttribute('data-flow-kind','decision');
  await page.getByRole('combobox',{name:'Hierarchy topology'}).selectOption('link:flow');
  const result=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return {
      flowKind:e.projectionType,source:e.focus,working:e.workingTopology,
      visible:[...e.layout.nodes.keys()],unchanged:JSON.stringify(e.cw),
      legacyActive:!!document.getElementById('surface-ssvg'),
    };
  });
  expect(result.flowKind).toBe('flowchart');
  expect(result.source).toBe('#FILE:flowfixture:A01_start');
  expect(result.visible).toContain('#FILE:flowfixture:A02_input');
  expect(result.working).toBe('link:flow');
  expect(result.unchanged).toBe(before.cw);
  expect(result.legacyActive).toBe(false);
});

test('Event/Function/Data behavior inspector resolves exact owner-local CW addresses',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  await page.locator('[data-entity-ref="#FILE:index"] rect').click();
  const behavior=page.locator('.cw2d-behavior-edge');
  expect(await behavior.count()).toBeGreaterThanOrEqual(4);
  const causal=behavior.filter({hasText:'event_handler'});
  await expect(causal).toHaveCount(1);
  await causal.locator('summary').click();
  const from=causal.getByRole('button',{name:'From: #FILE:index/EVENT_OPEN_PAGE'});
  await from.click();
  const address=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().selectedProperty;
  });
  expect(address).toEqual({entity_ref:'#FILE:index',property_ref:'EVENT_OPEN_PAGE'});
  const raw=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return e.cw.entities.find(ent=>ent.id==='#FILE:index')
      .properties.find(p=>p.id==='EVENT_OPEN_PAGE').property_type_ref;
  });
  expect(raw).toBe('event');
});

test('Property endpoint Link menu shows exact pinned Event rules, and duplicate is nonmutating',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const document=JSON.stringify(e.cw);
    e.openLinkMenu(
      {type:'prop',entity_ref:'#FILE:index',property_ref:'EVENT_OPEN_PAGE'},
      {type:'prop',entity_ref:'#FILE:index',property_ref:'FUNCTION_OPEN_PAGE'},
      {clientX:390,clientY:280});
    return document;
  });
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await expect(menu.locator('[data-choice-id="RULESET_LINK_EVENT_HANDLER"]')).toHaveCount(1);
  await expect(menu.locator('[data-choice-id="RULESET_LINK_EVENT_INPUT"]')).toHaveCount(0);
  await menu.locator('[data-choice-id="RULESET_LINK_EVENT_HANDLER"]').click();
  await expect(menu).not.toHaveAttribute('open','');
  const after=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  expect(after).toBe(before);
  await expect(page.locator('.cw2d-status')).toContainText('already exists');
});

test('Property Link menu rejects unsupported cross-owner Event handler without mutation',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const result=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const before=JSON.stringify(e.cw);
    const rules=e.catalog?.link_rulesets??[];
    e.openLinkMenu(
      {type:'prop',entity_ref:'#FILE:index',property_ref:'EVENT_OPEN_PAGE'},
      {type:'prop',entity_ref:'#FILE:renderer',property_ref:'FUNCTION_RESOLVE_PAGE'},
      {clientX:390,clientY:280});
    return {before,after:JSON.stringify(e.cw),
      menu:e.menu.hasAttribute('open'),
      pinned:rules.some(x=>x.link_type_ref==='event_handler')};
  });
  expect(result.pinned).toBe(true);
  expect(result.menu).toBe(false);
  expect(result.after).toBe(result.before);
  await expect(page.locator('.cw2d-status')).toContainText('No compatible pinned Link Ruleset');
});

test('Fit enlarges CW projection without changing canonical semantics',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    return {cw:JSON.stringify(editor.cw),view:{...editor.view}};
  });
  await page.getByRole('button',{name:'Fit',exact:true}).click();
  const after=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    return {cw:JSON.stringify(editor.cw),view:{...editor.view}};
  });
  expect(after.cw).toEqual(before.cw);
  expect(after.view.zoom).toBeGreaterThan(before.view.zoom);
});

test('CW FlowNode create uses explicit profile and survives canonical Save/Restore',async({page})=>{
  const root=resolve('StartTemplate/FlowNode_CW_Import_Test_v1.3');
  const entries=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())walk(path);
      else if(item.isFile()&&!item.name.endsWith('.md')){
        entries.push({name:'FlowNode_CW_Import_Test_v1.3/'+
          relative(root,path).split(sep).join('/'),data:readFileSync(path)});
      }
    }
  }
  walk(root);
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'FlowNode_CW_Import_Test_v1.3.cwpkg',mimeType:'application/zip',
    buffer:Buffer.from(createStoreZip(entries)),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const baseline=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.length;
  });
  await page.getByRole('button',{name:'+ FlowNode'}).click();
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-context-field="prototype"]')
    .selectOption('#FILE:flowfixture:A01_start');
  await menu.locator('[data-context-field="id"]')
    .fill('#FILE:flowfixture:NEW_start');
  await menu.locator('[data-context-field="name"]').fill('New canonical start');
  await menu.getByRole('button',{name:'Create FlowNode'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.length;
  })).toBe(baseline+1);
  const actual=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const node=e.cw.entities.find(x=>x.id==='#FILE:flowfixture:NEW_start');
    return {node,topology:e.workingTopology,focus:e.focus};
  });
  expect(actual.node).toMatchObject({
    id:'#FILE:flowfixture:NEW_start',entity_type_ref:'FILE',
    name:'New canonical start',
    metadata:{structure:{node_flow_type_ref:'start'}},
  });
  expect(actual.node.properties).toEqual([]);
  expect(actual.topology).toBe('model');
  expect(actual.focus).toBe('#FILE:flowfixture:NEW_start');
  await page.reload();
  await expect(page.locator('[data-entity-ref="#FILE:flowfixture:NEW_start"]'))
    .toBeVisible();
  const [download]=await Promise.all([
    page.waitForEvent('download'),page.getByRole('button',{name:'Save'}).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.cwpkg$/);
});

test('StateBind requires explicit target bind point and preserves existing canonical Link',async({page})=>{
  const root=resolve('StartTemplate/FlowNode_CW_Import_Test_v1.3');
  const entries=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())walk(path);
      else if(item.isFile()&&!item.name.endsWith('.md')){
        entries.push({name:'FlowNode_CW_Import_Test_v1.3/'+
          relative(root,path).split(sep).join('/'),data:readFileSync(path)});
      }
    }
  }
  walk(root);
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'FlowNode_CW_Import_Test_v1.3.cwpkg',mimeType:'application/zip',
    buffer:Buffer.from(createStoreZip(entries)),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const before=JSON.stringify(e.cw);
    e.openLinkMenu(
      {type:'main',entity_ref:'#FILE:flowfixture:S03_toggle'},
      {type:'main',entity_ref:'#FILE:flowfixture:A22_valid'},
      {clientX:390,clientY:280});
    return before;
  });
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-choice-id="RULESET_LINK_STATE_BIND"]').click();
  await expect(menu.locator('[data-context-field="bind_point_ref"]')).toBeVisible();
  await menu.getByRole('button',{name:'Create StateBind'}).click();
  await expect(menu).toHaveAttribute('open','');
  await expect(page.locator('.cw2d-status')).toContainText('explicit bind_point_ref');
  await menu.locator('[data-context-field="bind_point_ref"]').fill('condition');
  await menu.getByRole('button',{name:'Create StateBind'}).click();
  await expect(menu).not.toHaveAttribute('open','');
  await expect(page.locator('.cw2d-status')).toContainText('already exists');
  const after=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  expect(after).toBe(before);
});

test('Flowchart child Add writes new Entity and Flow Link as one canonical commit',async({page})=>{
  const root=resolve('StartTemplate/FlowNode_CW_Import_Test_v1.3');
  const entries=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())walk(path);
      else if(item.isFile()&&!item.name.endsWith('.md')){
        entries.push({name:'FlowNode_CW_Import_Test_v1.3/'+
          relative(root,path).split(sep).join('/'),data:readFileSync(path)});
      }
    }
  }
  walk(root);
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'FlowNode_CW_Import_Test_v1.3.cwpkg',mimeType:'application/zip',
    buffer:Buffer.from(createStoreZip(entries)),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const baseline=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    const count=editor.cw.entities.length;
    const links=editor.links().length;
    editor.setProjection('flowchart');
    editor.openFlowChildCreate('#FILE:flowfixture:A06_fork_checks');
    return {count,links};
  });
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-context-field="prototype"]')
    .selectOption({label:'process · FILE'});
  await menu.locator('[data-context-field="id"]')
    .fill('#FILE:flowfixture:NEW_process');
  await menu.locator('[data-context-field="name"]').fill('New process');
  await menu.getByRole('button',{name:'Create connected FlowNode'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.length;
  })).toBe(baseline.count+1);
  const result=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const parent=e.cw.entities.find(n=>n.id==='#FILE:flowfixture:A06_fork_checks');
    return {
      focus:e.focus,topology:e.workingTopology,
      entity:e.cw.entities.find(n=>n.id==='#FILE:flowfixture:NEW_process'),
      link:parent.properties.find(p=>p.value?.link_type_ref==='flow'
        &&p.value?.child_ref==='#FILE:flowfixture:NEW_process'),
      totalLinks:e.links().length,
    };
  });
  expect(result.entity.properties).toEqual([]);
  expect(result.entity.metadata.structure.node_flow_type_ref).toBe('process');
  expect(result.link.ruleset_ref).toBe('RULESET_LINK_FLOW');
  expect(result.totalLinks).toBe(baseline.links+1);
  expect(result.focus).toBe('#FILE:flowfixture:NEW_process');
  expect(result.topology).toBe('model');
  await page.reload();
  await expect(page.locator('[data-entity-ref="#FILE:flowfixture:NEW_process"]'))
    .toBeVisible();
});

test('Event Condition UI creates typed boolean equality with canonical target owner',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const initial=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    const original=editor.cw.entities.find(e=>e.id==='#FILE:renderer').properties.length;
    editor.openLinkMenu(
      {type:'prop',entity_ref:'#FILE:index',property_ref:'DATA_PAGE_REQUEST'},
      {type:'prop',entity_ref:'#FILE:renderer',property_ref:'EVENT_RENDER_PAGE'},
      {clientX:340,clientY:240});
    return original;
  });
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  await menu.locator('[data-choice-id="RULESET_LINK_EVENT_CONDITION"]').click();
  await menu.locator('[data-context-field="condition_mode"]').selectOption('value_equals');
  await menu.locator('[data-context-field="expected_value_type"]').selectOption('boolean');
  await menu.locator('[data-context-field="expected_value"]').fill('false');
  await menu.getByRole('button',{name:'Create Event Condition'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(e=>e.id==='#FILE:renderer').properties.length;
  })).toBe(initial+1);
  const result=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(e=>e.id==='#FILE:renderer')
      .properties.filter(p=>p.value?.link_type_ref==='event_condition'
        &&p.value?.condition_mode==='value_equals').at(-1);
  });
  expect(result.ruleset_ref).toBe('RULESET_LINK_EVENT_CONDITION');
  expect(result.value.parent_ref).toEqual({entity_ref:'#FILE:index',property_ref:'DATA_PAGE_REQUEST'});
  expect(result.value.child_ref).toBe('EVENT_RENDER_PAGE');
  expect(result.value.expected_value).toBe(false);
  await page.reload();
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const again=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(e=>e.id==='#FILE:renderer')
      .properties.some(p=>p.value?.link_type_ref==='event_condition'
        &&p.value?.condition_mode==='value_equals'
        &&p.value.expected_value===false);
  });
  expect(again).toBe(true);
});
test('Function Call UI accepts only owner-local Data refs and commits canonical Link',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const count=e.cw.entities.find(x=>x.id==='#FILE:renderer').properties.length;
    e.openLinkMenu(
      {type:'prop',entity_ref:'#FILE:renderer',property_ref:'FUNCTION_RESOLVE_PAGE'},
      {type:'prop',entity_ref:'#FILE:renderer',property_ref:'FUNCTION_COMPOSE_DOCUMENT'},
      {clientX:370,clientY:240});
    return count;
  });
  const menu=page.locator('webgui-context-menu');
  await menu.locator('[data-choice-id="RULESET_LINK_FUNCTION_CALL"]').click();
  await menu.locator('[data-context-field="input_refs"]').fill('UNKNOWN_DATA');
  await menu.getByRole('button',{name:'Create Function Call'}).click();
  await expect(menu).toHaveAttribute('open','');
  await expect(page.locator('.cw2d-status')).toContainText('must resolve in the same owner');
  await menu.locator('[data-context-field="input_refs"]').fill('DATA_SELECTED_CONTENT');
  await menu.locator('[data-context-field="output_refs"]').fill('DATA_RENDER_DRAFT');
  await menu.getByRole('button',{name:'Create Function Call'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(x=>x.id==='#FILE:renderer').properties.length;
  })).toBe(before+1);
  const link=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(x=>x.id==='#FILE:renderer')
      .properties.find(p=>p.value?.link_type_ref==='function_call');
  });
  expect(link.value).toEqual({
    link_type_ref:'function_call',parent_ref:'FUNCTION_RESOLVE_PAGE',
    child_ref:'FUNCTION_COMPOSE_DOCUMENT',
    input_refs:['DATA_SELECTED_CONTENT'],output_refs:['DATA_RENDER_DRAFT'],properties:{},
  });
  await page.getByRole('button',{name:'Undo'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.find(x=>x.id==='#FILE:renderer')
      .properties.some(p=>p.value?.link_type_ref==='function_call');
  })).toBe(false);
});

test('Merge Check examines two canonical Entities without changing CW or creating links',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const before=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return JSON.stringify(e.cw);
  });
  await page.locator('[data-entity-ref="#FILE:index"] rect').click();
  await page.locator('[data-entity-ref="#FILE:style"] rect').click({modifiers:['Control']});
  await page.getByRole('button',{name:'Merge Check'}).click();
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  const report=await menu.locator('[data-context-field="report"]').inputValue();
  const diagnostics=JSON.parse(report);
  expect(diagnostics.can_auto_commit).toBe(false);
  expect(diagnostics.source_entity_ref).toBe('#FILE:index');
  expect(diagnostics.target_entity_ref).toBe('#FILE:style');
  expect(diagnostics.reference_sites.length).toBeGreaterThan(0);
  const after=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  expect(after).toBe(before);
});

test('explicit CW Entity Merge remaps MEMBERS and can be undone atomically',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const parent='#ABS:UltralightCMS';
  const source=parent+':Merge_source',target=parent+':Merge_target';
  const menu=page.locator('webgui-context-menu');
  for(const name of ['Merge source','Merge target']){
    await page.getByRole('button',{name:'+ General'}).click();
    await menu.locator('[data-context-field="name"]').fill(name);
    await menu.getByRole('button',{name:'Create',exact:true}).click();
    await expect.poll(async()=>page.evaluate(async()=>{
      const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
      const e=Cw2dSurface.editor();
      return e.cw.entities.filter(x=>x.name.startsWith('Merge ')).length;
    })).toBe(name==='Merge source'?1:2);
  }
  await expect(page.locator(`[data-entity-ref="${source}"] rect`)).toBeVisible();
  await expect(page.locator(`[data-entity-ref="${target}"] rect`)).toBeVisible();
  await page.locator(`[data-entity-ref="${source}"] rect`).click();
  await page.locator(`[data-entity-ref="${target}"] rect`).click({modifiers:['Control']});
  const selected=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return [...Cw2dSurface.editor().selected];
  });
  expect(selected).toEqual([source,target]);
  await page.getByRole('button',{name:'Merge',exact:true}).click();
  if((await menu.getAttribute('open'))===null){
    const status=await page.locator('.cw2d-status').textContent();
    throw Error('Canonical merge form unavailable: '+status);
  }
  await expect(menu).toHaveAttribute('open','');
  await expect(menu.locator('[data-context-field="source"]')).toHaveValue(source);
  await expect(menu.locator('[data-context-field="target"]')).toHaveValue(target);
  await menu.getByRole('button',{name:'Commit canonical merge'}).click();
  await expect(page.locator('.cw2d-status')).toContainText('requires explicit MERGE');
  await menu.locator('[data-context-field="confirm"]').fill('MERGE');
  await menu.getByRole('button',{name:'Commit canonical merge'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return e.cw.entities.some(x=>x.id==='#ABS:UltralightCMS:Merge_source');
  })).toBe(false);
  const updated=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    const parent=e.cw.entities.find(x=>x.id==='#ABS:UltralightCMS');
    return {
      refs:parent.properties.find(p=>p.id==='MEMBERS').value.member_refs,
      focus:e.focus,
      count:e.cw.entities.filter(x=>x.id.endsWith(':Merge_target')).length,
    };
  });
  expect(updated.refs).not.toContain(source);
  expect(updated.refs.filter(x=>x===target)).toHaveLength(1);
  expect(updated.count).toBe(1);
  expect(updated.focus).toBe(target);
  await page.getByRole('button',{name:'Undo'}).click();
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.some(x=>x.id==='#ABS:UltralightCMS:Merge_source');
  })).toBe(true);
});

test('Merge conflict UI displays both exact Event payloads and requires explicit choice',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  // UI-only sandbox: synthetic conflicting records are never committed.
  // Canonical merge candidate correctness has independent Node tests.
  await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const {cwNavigation}=await import('/static/cw/navigation.js');
    const editor=Cw2dSurface.editor();
    const prop=mode=>({
      id:'EVENT',property_type_ref:'event',ruleset_ref:'RULESET_EVENT',
      status:'unlocked',value:{event_type_ref:mode,properties:{}},
    });
    const e=(id,mode)=>({
      id,name:'Same',entity_type_ref:'FILE',status:'unlocked',
      metadata:{},properties:[prop(mode)],
    });
    editor.cw={entities:[e('#FILE:ConflictA','open'),
      e('#FILE:ConflictB','close')]};
    editor.navigation=cwNavigation(editor.cw);
    editor.selected=new Set(['#FILE:ConflictA','#FILE:ConflictB']);
    editor.openMerge();
  });
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  const comparison=await menu.locator('[data-context-field="properties"]').inputValue();
  expect(comparison).toContain('"event_type_ref": "open"');
  expect(comparison).toContain('"event_type_ref": "close"');
  const decision=menu.locator('[data-context-field="choice_0"]');
  await expect(decision).toHaveValue('');
  await expect(decision.locator('option')).toHaveCount(4);
  await decision.selectOption('keep_both');
  const rename=menu.locator('[data-context-field="property_id_0"]');
  await expect(rename).toBeEnabled();
  await expect(rename).toHaveValue('EVENT_MERGED');
  await menu.getByRole('button',{name:'Commit canonical merge'}).click();
  await expect(menu).toHaveAttribute('open','');
  await expect(page.locator('.cw2d-status')).toContainText('requires explicit MERGE');
  await menu.getByRole('button',{name:'Cancel'}).click();
  await expect(menu).not.toHaveAttribute('open','');
});


test('Keep Both round-trip: canonical FlowNode merge, server commit, reload, export and reimport',async({page})=>{
  const fixtureRoot=resolve('StartTemplate/FlowNode_CW_Import_Test_v1.3');
  const entries=[];
  function visit(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name);
      if(item.isDirectory())visit(path);
      else if(item.isFile()&&!item.name.endsWith('.md'))
        entries.push({name:'FlowNode_CW_Import_Test_v1.3/'+
          relative(fixtureRoot,path).split(sep).join('/'),data:readFileSync(path)});
    }
  }
  visit(fixtureRoot);
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'FlowNode_CW_Import_Test_v1.3.cwpkg',mimeType:'application/zip',
    buffer:Buffer.from(createStoreZip(entries)),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const source='#FILE:flowfixture:MergeSource';
  const target='#FILE:flowfixture:MergeTarget';
  const before=await page.evaluate(async({source,target})=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const {createFlowNode}=await import('/static/cw/flow_node_authoring.js');
    const editor=Cw2dSurface.editor();
    const initial=editor.cw.entities.length;
    const prototype='#FILE:flowfixture:A21_validate';
    let draft=editor.cw;
    for(const [ref,label] of [[source,'Source'],[target,'Target']]){
      draft=createFlowNode(draft,editor.catalog,{
        prototype_entity_ref:prototype,entity_ref:ref,name:'Merge '+label,
      }).model;
      const newlyCreated=draft.entities.find(e=>e.id===ref);
      newlyCreated.properties.push({
        id:'DATA_MERGE',property_type_ref:'data',ruleset_ref:'RULESET_DATA',
        status:'unlocked',value:{
          data_type_ref:'merge_payload',value:null,properties:{label},
        },
      });
    }
    await editor.commit(draft,'Added two canonical merge candidates');
    return initial;
  },{source,target});
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.length;
  })).toBe(before+2);
  await page.evaluate(async({source,target})=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    editor.selected=new Set([source,target]);
    editor.openMerge();
  },{source,target});
  const menu=page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open','');
  const compare=await menu.locator('[data-context-field="properties"]').inputValue();
  expect(compare).toContain('"label": "Source"');
  expect(compare).toContain('"label": "Target"');
  await menu.locator('[data-context-field="choice_0"]').selectOption('keep_both');
  await menu.locator('[data-context-field="property_id_0"]').fill('DATA_FROM_SOURCE');
  await menu.locator('[data-context-field="confirm"]').fill('MERGE');
  await menu.getByRole('button',{name:'Commit canonical merge'}).click();
  await expect.poll(async()=>page.evaluate(async(source)=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().cw.entities.some(e=>e.id===source);
  },source)).toBe(false);
  const asserted=async()=>page.evaluate(async({source,target})=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const editor=Cw2dSurface.editor();
    const owner=editor.cw.entities.find(e=>e.id===target);
    return {
      sourcePresent:editor.cw.entities.some(e=>e.id===source),
      targetCount:editor.cw.entities.filter(e=>e.id===target).length,
      targetProps:owner?.properties.filter(p=>p.property_type_ref==='data')
        .map(p=>({id:p.id,label:p.value?.properties?.label})),
      entityCount:editor.cw.entities.length,
      hasLegacySurface:!!document.getElementById('surface-ssvg'),
    };
  },{source,target});
  const expected={
    sourcePresent:false,targetCount:1,
    targetProps:[
      {id:'DATA_MERGE',label:'Target'},
      {id:'DATA_FROM_SOURCE',label:'Source'},
    ],
    entityCount:before+1,
    hasLegacySurface:false,
  };
  expect(await asserted()).toEqual(expected);
  await page.reload();
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  expect(await asserted()).toEqual(expected);
  const [download]=await Promise.all([
    page.waitForEvent('download'),page.getByRole('button',{name:'Save'}).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.cwpkg$/);
  const exported=readFileSync(await download.path());
  expect(exported.length).toBeGreaterThan(2000);
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Merged_FlowNode.cwpkg',mimeType:'application/zip',buffer:exported,
  });
  await expect.poll(async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return Cw2dSurface.editor().source?.name;
  })).toBe('FlowNode_CW_Import_Test_v1.3');
  expect(await asserted()).toEqual(expected);
});

test('projection Generations ↓ selects 0/1/2 true CW MEMBERS depths without changing canonical model',async({page})=>{
  await page.goto('/');
  await page.locator('input[accept*=".cwpkg"]').setInputFiles({
    name:'Ultralight_CMS.cwpkg',mimeType:'application/zip',buffer:fixturePackage(),
  });
  await expect(page.locator('.cw2d-layout-handle')).toBeVisible();
  const depth=page.getByRole('combobox',{name:'Generations downward'});
  await expect(depth).toHaveValue('1');
  const initial=await page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    return JSON.stringify(Cw2dSurface.editor().cw);
  });
  const inspect=async()=>page.evaluate(async()=>{
    const {Cw2dSurface}=await import('/static/surfaces/cw2d.js');
    const e=Cw2dSurface.editor();
    return {
      refs:[...e.layout.nodes.keys()],
      edges:e.layout.edges.map(x=>[x.source_ref,x.target_ref]),
      cw:JSON.stringify(e.cw),
    };
  });
  const one=await inspect();
  expect(one.refs).toContain('#ABS:UltralightCMS:RenderPipeline');
  expect(one.edges.some(x=>x[0]==='#ABS:UltralightCMS:RenderPipeline')).toBe(false);
  await depth.selectOption('0');
  const zero=await inspect();
  expect(zero.refs).toEqual(['#ABS:UltralightCMS']);
  expect(zero.edges).toEqual([]);
  await depth.selectOption('2');
  const two=await inspect();
  expect(two.refs).toContain('#ABS:UltralightCMS:RenderPipeline');
  expect(two.edges).toContainEqual([
    '#ABS:UltralightCMS:RenderPipeline','#FILE:index',
  ]);
  expect(two.cw).toBe(initial);
  await page.getByRole('combobox',{name:'2D projection'}).selectOption('mindmap');
  await depth.selectOption('2');
  const mindmap=await inspect();
  expect(mindmap.edges).toContainEqual([
    '#ABS:UltralightCMS:RenderPipeline','#FILE:renderer',
  ]);
  expect(mindmap.cw).toBe(initial);
  await page.reload();
  await expect(page.locator('.cw2d-layout-handle')).toHaveCount(2);
  await expect(page.getByRole('combobox',{name:'2D projection'})).toHaveValue('mindmap');
  await expect(depth).toHaveValue('2');
  const restored=await inspect();
  expect(restored.edges).toContainEqual([
    '#ABS:UltralightCMS:RenderPipeline','#FILE:renderer',
  ]);
  expect(restored.cw).toBe(initial);
});


test('global toolbar excludes contextual editing and topology controls',async({page})=>{
  await page.goto('/');
  const global=page.locator('.cw2d-toolbar');
  await expect(global.getByRole('button',{name:'Open'})).toBeVisible();
  await expect(global.getByRole('button',{name:'Save'})).toBeVisible();
  for(const action of ['Rename','Delete','Multi Link','Merge','Reset Layout']){
    await expect(global.getByRole('button',{name:action,exact:true})).toHaveCount(0);
  }
  await expect(page.getByRole('combobox',{name:'Hierarchy topology'})).toBeVisible();
  await expect(page.locator('.cw2d-view-controls').getByRole('button',{name:'Reset Layout'})).toBeVisible();
});
