import { test, expect } from '@playwright/test';

async function resetPersistedSsvg(page) {
  await page.request.post('/api/ssvg/state/reset');
}

async function waitForSsvg(page, { reset = true } = {}) {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error?.stack ?? error)));
  if (reset) await resetPersistedSsvg(page);
  await page.goto('/');
  await expect(page.locator('#surface-ssvg')).toBeVisible();
  await expect(page.locator('svg.ssvg-canvas')).toBeVisible();
  await page.waitForFunction(() => document.documentElement.dataset.structureSurface === 'ssvg');
  return errors;
}

async function editorSnapshot(page) {
  return page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    return SsvgSurface.editor().snapshot();
  });
}

async function editorState(page) {
  return page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    return {
      document: structuredClone(editor.document),
      selected: [...editor.selected],
      selectedLinkRef: editor.selectedLinkRef,
    };
  });
}

async function dragLocatorTo(page, source, target, { steps = 12 } = {}) {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) throw new Error('drag endpoint is not visible');
  const sx = sourceBox.x + sourceBox.width / 2;
  const sy = sourceBox.y + sourceBox.height / 2;
  const tx = targetBox.x + targetBox.width / 2;
  const ty = targetBox.y + targetBox.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(tx, ty, { steps });
  await page.mouse.up();
}

test('live SSVG editor creates and edits a Mindmap through real pointer UI', async ({ page }) => {
  const errors = await waitForSsvg(page);
  const canvas = page.locator('svg.ssvg-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('SSVG canvas has no bounds');

  await page.mouse.dblclick(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect(page.locator('webgui-context-menu')).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Mindmap', exact: true }).click();

  await expect(page.locator('.ssvg-projection-label')).toHaveCount(0);
  await expect(page.locator('.ssvg-frame')).toHaveCount(0);
  await expect(page.locator('.ssvg-item')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Auto align/i })).toHaveCount(0);
  await expect(page.locator('.ssvg-auto-align-control')).toHaveCount(1);

  const rootRef = await page.locator('.ssvg-item').first().getAttribute('data-item-ref');
  expect(rootRef).toBeTruthy();

  const rightAnchor = page.locator(`.ssvg-item[data-item-ref="${rootRef}"] .ssvg-anchor[data-side="right"] .ssvg-anchor-hit`);
  const anchorBox = await rightAnchor.boundingBox();
  if (!anchorBox) throw new Error('root right anchor has no bounds');

  await page.mouse.move(anchorBox.x + anchorBox.width / 2, anchorBox.y + anchorBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(anchorBox.x + 240, anchorBox.y, { steps: 12 });
  await page.mouse.up();

  await expect(page.locator('.ssvg-item')).toHaveCount(2);
  await expect(page.locator('.ssvg-link-group')).toHaveCount(1);

  const beforeGroupDrag = await editorState(page);
  const projectionBefore = beforeGroupDrag.document.projections[0];
  const originBefore = [...projectionBefore.origin];

  const groupHandle = page.locator('.ssvg-child-group-handle[data-side="right"]').first();
  await expect(groupHandle).toBeVisible();
  const groupParentRef = await groupHandle.getAttribute('data-parent-ref');
  const groupSide = await groupHandle.getAttribute('data-side');
  expect(groupParentRef).toBeTruthy();
  expect(groupSide).toBe('right');
  const groupBox = await groupHandle.boundingBox();
  if (!groupBox) throw new Error('layout handle has no bounds');
  const dragDx = 38;
  const dragDy = 21;
  await page.mouse.move(groupBox.x + groupBox.width / 2, groupBox.y + groupBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    groupBox.x + groupBox.width / 2 + dragDx,
    groupBox.y + groupBox.height / 2 + dragDy,
    { steps: 10 },
  );
  await page.mouse.up();

  const groupBoxAfter = await groupHandle.boundingBox();
  if (!groupBoxAfter) throw new Error('layout handle has no bounds after drag');
  expect(Math.abs((groupBoxAfter.x - groupBox.x) - dragDx)).toBeLessThan(2);
  expect(Math.abs((groupBoxAfter.y - groupBox.y) - dragDy)).toBeLessThan(2);

  await expect.poll(async () => {
    const state = await editorState(page);
    return state.document.projections[0].child_group_positions?.[groupParentRef]?.[groupSide] ?? null;
  }).not.toBeNull();

  const afterGroupDrag = await editorState(page);
  const projectionAfter = afterGroupDrag.document.projections[0];
  const groupOffset = projectionAfter.child_group_positions[groupParentRef][groupSide];
  expect(projectionAfter.origin).toEqual(originBefore);
  expect(Math.abs(groupOffset[0])).toBeGreaterThan(5);
  expect(Math.abs(groupOffset[1])).toBeGreaterThan(5);

  const master = page.locator(`.ssvg-item[data-item-ref="${rootRef}"][data-master-node="true"]`);
  const masterBoxBefore = await master.boundingBox();
  if (!masterBoxBefore) throw new Error('master node has no bounds');
  const originBeforeProjectionDrag = [...projectionAfter.origin];
  await page.mouse.move(masterBoxBefore.x + masterBoxBefore.width / 2, masterBoxBefore.y + masterBoxBefore.height / 2);
  await page.mouse.down();
  await page.mouse.move(masterBoxBefore.x + masterBoxBefore.width / 2 + 60, masterBoxBefore.y + masterBoxBefore.height / 2 + 33, { steps: 10 });
  await page.mouse.up();

  const afterProjectionDrag = await editorState(page);
  expect(afterProjectionDrag.document.projections[0].origin[0]).toBeGreaterThan(originBeforeProjectionDrag[0] + 40);
  expect(afterProjectionDrag.document.projections[0].origin[1]).toBeGreaterThan(originBeforeProjectionDrag[1] + 20);

  await master.dblclick();
  const contextMenu = page.locator('webgui-context-menu');
  await expect(contextMenu).toHaveAttribute('open', '');
  await expect(contextMenu.locator('select[name="semantic_zoom_mode"]')).toHaveValue('auto');
  await contextMenu.locator('select[name="semantic_zoom_mode"]').selectOption('property');
  await contextMenu.getByRole('button', { name: 'Apply' }).click();
  await expect(contextMenu).not.toHaveAttribute('open', '');

  const snapshot = await editorSnapshot(page);
  expect(snapshot.projections[0].semantic_zoom_mode).toBe('property');
  expect(snapshot.links[0].link_type).toBe('parent');
  expect(errors).toEqual([]);
});

test('Auto Align toggle is node-local and does not affect siblings', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { SemanticCommands } = await import('/static/ssvg/core/semantic_commands.js');
    const { MindmapProjection } = await import('/static/ssvg/projections/mindmap/index.js');

    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('mindmap', { x: 420, y: 330 });
    const root = editor.document.items.find(item => item.id === projection.root_ref);
    const a = SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    const b = SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    editor.render();
    return { root: root.id, a: a.id, b: b.id };
  });

  await expect(page.locator('.ssvg-auto-align-control')).toHaveCount(3);
  await page.locator(`.ssvg-item[data-item-ref="${refs.a}"] .ssvg-auto-align-control`).click();

  const state = await editorState(page);
  const a = state.document.items.find(item => item.id === refs.a);
  const b = state.document.items.find(item => item.id === refs.b);
  expect(a.auto_align_enabled).toBe(false);
  expect(b.auto_align_enabled).toBe(true);
  expect(errors).toEqual([]);
});

test('live link endpoint drag rewires the existing Flowchart LINK identity', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { SemanticCommands } = await import('/static/ssvg/core/semantic_commands.js');
    const { FlowchartProjection } = await import('/static/ssvg/projections/flowchart/index.js');

    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('flowchart', { x: 420, y: 330 });
    const root = editor.document.items.find(item => item.id === projection.root_ref);
    const b = SemanticCommands.addGraphChild(editor.document, FlowchartProjection, root, 'general', 'right');
    const c = SemanticCommands.addGraphChild(editor.document, FlowchartProjection, b, 'general', 'right');
    const ab = editor.document.links.find(link => link.source_ref === root.id && link.target_ref === b.id);
    const bc = editor.document.links.find(link => link.source_ref === b.id && link.target_ref === c.id);
    editor.render();
    return { a: root.id, b: b.id, c: c.id, ab: ab.id, bc: bc.id };
  });

  const linkGroup = page.locator(`.ssvg-link-group[data-link-ref="${refs.ab}"]`);
  const linkHit = linkGroup.locator('.ssvg-link-hit');
  const linkVisual = linkGroup.locator('.ssvg-link');
  const linkDiag = await linkVisual.evaluate(path => {
    const style = getComputedStyle(path);
    const length = path.getTotalLength();
    const point = path.getPointAtLength(length / 2);
    const matrix = path.getScreenCTM();
    const screen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
    return {
      stroke: style.stroke,
      strokeWidth: style.strokeWidth,
      opacity: style.opacity,
      visibility: style.visibility,
      display: style.display,
      length,
      screen: { x: screen.x, y: screen.y },
      d: path.getAttribute('d'),
    };
  });
  console.log('SSVG_LINK_DIAG', JSON.stringify(linkDiag));
  expect(linkDiag.stroke).not.toBe('none');
  expect(Number.parseFloat(linkDiag.strokeWidth)).toBeGreaterThan(0);
  expect(linkDiag.length).toBeGreaterThan(0);
  // Flowchart uses the same shared FloatType connector default as Mindmap.
  expect(linkDiag.d).toContain(' C ');
  await page.mouse.click(linkDiag.screen.x, linkDiag.screen.y);
  await expect(linkGroup).toHaveClass(/selected/);

  const targetEndpoint = page.locator(`.ssvg-link-endpoint-target[data-link-ref="${refs.ab}"]`);
  const cLeftAnchor = page.locator(`.ssvg-item[data-item-ref="${refs.c}"] .ssvg-anchor[data-side="left"] .ssvg-anchor-hit`);
  await dragLocatorTo(page, targetEndpoint, cLeftAnchor);

  const after = await editorState(page);
  const rewired = after.document.links.find(link => link.id === refs.ab);
  const unrelated = after.document.links.find(link => link.id === refs.bc);

  expect(rewired.source_ref).toBe(refs.a);
  expect(rewired.target_ref).toBe(refs.c);
  expect(rewired.target_anchor).toBe('left');
  expect(unrelated.source_ref).toBe(refs.b);
  expect(unrelated.target_ref).toBe(refs.c);
  expect(after.document.links.filter(link => link.id === refs.ab)).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('semantic arrow navigation follows persisted anchors rather than geometry', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { SemanticCommands } = await import('/static/ssvg/core/semantic_commands.js');
    const { MindmapProjection } = await import('/static/ssvg/projections/mindmap/index.js');

    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('mindmap', { x: 500, y: 360 });
    const root = editor.document.items.find(item => item.id === projection.root_ref);
    const right = SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    editor.selected = new Set([root.id]);
    editor.render();
    return { root: root.id, right: right.id };
  });

  await page.locator('svg.ssvg-canvas').focus();
  await page.keyboard.press('ArrowRight');

  const after = await editorState(page);
  expect(after.selected).toEqual([refs.right]);
  expect(errors).toEqual([]);
});


test('group handle double-click uses the shared context element and persists context fields', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { SemanticCommands } = await import('/static/ssvg/core/semantic_commands.js');
    const { MindmapProjection } = await import('/static/ssvg/projections/mindmap/index.js');

    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('mindmap', { x: 420, y: 330 });
    const root = editor.document.items.find(item => item.id === projection.root_ref);
    SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    editor.render();
    return { projection: projection.id, root: root.id };
  });

  const handle = page.locator(`.ssvg-child-group-handle[data-parent-ref="${refs.root}"][data-side="right"]`);
  await expect(handle).toBeVisible();
  await handle.dblclick();

  const contextMenu = page.locator('webgui-context-menu');
  await expect(contextMenu).toHaveAttribute('open', '');
  await contextMenu.locator('select[name="layout_mode"]').selectOption('left_right_array');
  await contextMenu.locator('input[name="array_width"]').fill('2');
  await contextMenu.locator('select[name="connector_type"]').selectOption('angular');
  await contextMenu.getByRole('button', { name: 'Apply' }).click();
  await expect(contextMenu).not.toHaveAttribute('open', '');
  await expect(page.locator('.ssvg-link-angular')).toHaveCount(2);

  const state = await editorState(page);
  expect(state.document.projections[0].child_group_settings[refs.root].right).toEqual({
    layout_mode: 'left_right_array',
    array_width: 2,
    connector_type: 'angular',
  });
  expect(errors).toEqual([]);
});


test('Schema is the canonical projection name and field rows can author cross-Schema relations', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { ProjectionRegistry } = await import('/static/ssvg/projections/index.js');

    const editor = SsvgSurface.editor();
    const left = editor.addProjection('schema', { x: 260, y: 320 });
    const right = editor.addProjection('schema', { x: 720, y: 320 });

    const leftField = editor.document.boxes.find(box =>
      box.projection_ref === left.id && box.role === 'field'
    );
    const rightField = editor.document.boxes.find(box =>
      box.projection_ref === right.id && box.role === 'field'
    );

    editor.render();
    let obsoleteSchemaRejected = false;
    try {
      ProjectionRegistry.get('relational_schema');
    } catch {
      obsoleteSchemaRejected = true;
    }
    return {
      leftField: leftField.id,
      rightField: rightField.id,
      obsoleteSchemaRejected,
      paletteIds: ProjectionRegistry.list().map(projection => projection.id),
    };
  });

  expect(refs.paletteIds).toContain('schema');
  expect(refs.obsoleteSchemaRejected).toBe(true);
  expect(refs.paletteIds).not.toContain('relational_schema');

  const source = page.locator(
    `.ssvg-box[data-box-ref="${refs.leftField}"] .ssvg-anchor[data-side="right"] .ssvg-anchor-hit`
  );
  const target = page.locator(
    `.ssvg-box[data-box-ref="${refs.rightField}"] .ssvg-anchor[data-side="left"] .ssvg-anchor-hit`
  );
  await dragLocatorTo(page, source, target);

  const contextMenu = page.locator('webgui-context-menu');
  await expect(contextMenu).toHaveAttribute('open', '');
  await contextMenu.getByRole('button', { name: 'Relation', exact: true }).click();

  const state = await editorState(page);
  expect(state.document.projections.map(projection => projection.type)).toEqual(['schema', 'schema']);
  expect(state.document.links).toHaveLength(1);
  expect(state.document.links[0]).toMatchObject({
    projection_ref: null,
    source_ref: refs.leftField,
    target_ref: refs.rightField,
    link_type: 'relation',
  });
  expect(state.document.links[0].canonical_owner_ref).toBeTruthy();
  expect(state.document.links[0].canonical_property_ref).toBeTruthy();
  expect(errors).toEqual([]);
});


test('Backspace deletes ordinary nodes but master node requires projection confirmation', async ({ page }) => {
  const errors = await waitForSsvg(page);

  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const { SemanticCommands } = await import('/static/ssvg/core/semantic_commands.js');
    const { MindmapProjection } = await import('/static/ssvg/projections/mindmap/index.js');

    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('mindmap', { x: 420, y: 330 });
    const root = editor.document.items.find(item => item.id === projection.root_ref);
    const child = SemanticCommands.addGraphChild(editor.document, MindmapProjection, root, 'node', 'right');
    editor.render();
    return { projection: projection.id, root: root.id, child: child.id };
  });

  await page.locator(`.ssvg-item[data-item-ref="${refs.child}"]`).click();
  await page.locator('svg.ssvg-canvas').focus();
  await page.keyboard.press('Backspace');
  await expect(page.locator(`.ssvg-item[data-item-ref="${refs.child}"]`)).toHaveCount(0);

  await page.locator(`.ssvg-item[data-item-ref="${refs.root}"]`).click();
  await page.locator('svg.ssvg-canvas').focus();
  await page.keyboard.press('Backspace');

  const menu = page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open', '');
  let state = await editorState(page);
  expect(state.document.projections.some(projection => projection.id === refs.projection)).toBe(true);

  await menu.getByRole('button', { name: 'Delete projection', exact: true }).click();
  await expect(menu).not.toHaveAttribute('open', '');
  state = await editorState(page);
  expect(state.document.projections.some(projection => projection.id === refs.projection)).toBe(false);
  expect(errors).toEqual([]);
});


test('reload restores the same persisted 2D workspace and view while transient context menu resets', async ({ page }) => {
  const errors = await waitForSsvg(page);
  const refs = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    const projection = editor.addProjection('mindmap', { x: 360, y: 280 });
    editor.view = { x: 77, y: -33, zoom: 0.72 };
    editor.activeViewRef = 'all';
    editor.render();
    return { projection: projection.id, root: projection.root_ref };
  });

  await page.locator(`.ssvg-item[data-item-ref="${refs.root}"]`).dblclick();
  const menu = page.locator('webgui-context-menu');
  await expect(menu).toHaveAttribute('open', '');

  await expect.poll(async () => {
    const response = await page.request.get('/api/ssvg/state');
    const payload = await response.json();
    return payload.state?.document?.projections?.length ?? 0;
  }).toBe(1);

  const before = await page.request.get('/api/ssvg/state').then(response => response.json());
  await page.reload();
  await expect(page.locator('#surface-ssvg')).toBeVisible();
  await expect(page.locator('webgui-context-menu')).not.toHaveAttribute('open', '');

  const after = await page.request.get('/api/ssvg/state').then(response => response.json());
  expect(after.state).toEqual(before.state);

  const restored = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    return {
      projections: editor.document.projections.map(projection => projection.id),
      activeViewRef: editor.activeViewRef,
      view: structuredClone(editor.view),
    };
  });
  expect(restored.projections).toEqual([refs.projection]);
  expect(restored.activeViewRef).toBe('all');
  expect(restored.view).toEqual({ x: 77, y: -33, zoom: 0.72 });
  expect(errors).toEqual([]);
});


test('canonical CW parent import uses the same shared layout junction as authored nodes', async ({ page }) => {
  const errors = await waitForSsvg(page);
  const result = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    const cw = {
      entities: [
        {
          id: '#ROOT',
          name: 'Root',
          entity_type_ref: 'generic',
          properties: [{
            id: 'parent-link',
            property_type_ref: 'link',
            value: { link_type_ref: 'parent', parent_ref: '#ROOT', child_ref: '#CHILD' },
          }],
        },
        { id: '#CHILD', name: 'Child', entity_type_ref: 'generic', properties: [] },
      ],
    };
    editor.importCanonicalCw(cw, { name: 'CW parent import' });
    const root = editor.document.items.find(item => item.entity_ref === '#ROOT');
    const child = editor.document.items.find(item => item.entity_ref === '#CHILD');
    const link = editor.document.links.find(item => item.link_type === 'parent');
    return {
      rootRef: root.id,
      childRef: child.id,
      primaryType: root.primary_link_type_ref,
      hasCanonicalLink: Boolean(link?.canonical_property_ref),
      canonicalEntities: editor.document.cw.entities.length,
    };
  });
  expect(result.primaryType).toBe('parent');
  expect(result.hasCanonicalLink).toBe(true);
  expect(result.canonicalEntities).toBe(2);
  await expect(page.locator(`.ssvg-child-group-handle[data-parent-ref="${result.rootRef}"][data-side="right"]`)).toBeVisible();
  await expect(page.locator('.ssvg-link-group[data-link-type="parent"]')).toHaveCount(1);

  // The noncanonical editor snapshot must be accepted by the persistence API.
  await expect.poll(async () => {
    const response = await page.request.get('/api/ssvg/state');
    const payload = await response.json();
    return payload.state?.document?.cw?.entities?.length ?? 0;
  }).toBe(2);
  expect(errors).toEqual([]);
});
