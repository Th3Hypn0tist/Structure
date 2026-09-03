import { test, expect } from '@playwright/test';

async function waitForStructure(page) {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#scene');
    return canvas?.width > 0 && canvas?.height > 0;
  });
}

async function entityPoint(page, entityId) {
  return page.evaluate(async id => {
    const { state } = await import('/static/structure_runtime.js');
    const { project } = await import('/static/scene_view.js');
    const entity = state.workspace.entities.find(item => item.id === id);
    if (!entity) throw new Error(`Entity not found: ${id}`);
    const point = project(entity.position);
    if (!point) throw new Error(`Entity is behind camera: ${id}`);
    const density = window.devicePixelRatio || 1;
    return { x: point[0] / density, y: point[1] / density };
  }, entityId);
}

async function selectedIds(page) {
  return page.evaluate(async () => [...(await import('/static/structure_runtime.js')).state.selected].sort());
}

async function cameraSnapshot(page) {
  return page.evaluate(async () => {
    const camera = (await import('/static/structure_runtime.js')).state.workspace.camera;
    return { position: [...camera.position], reference: [...camera.reference] };
  });
}

async function emptyCanvasPoint(page) {
  return page.evaluate(async () => {
    const { pickEntity, canvas } = await import('/static/scene_view.js');
    const rect = canvas.getBoundingClientRect();
    const candidates = [
      [.50, .82], [.35, .78], [.65, .78], [.20, .68], [.80, .68],
      [.50, .62], [.25, .55], [.75, .55],
    ];
    for (const [rx, ry] of candidates) {
      const x = rect.left + rect.width * rx;
      const y = rect.top + rect.height * ry;
      if (document.elementFromPoint(x, y) === canvas && !pickEntity(x, y)) return { x, y };
    }
    throw new Error('No empty interactive canvas point found');
  });
}

async function emptySelectionRect(page, entityIds) {
  return page.evaluate(async ids => {
    const { state } = await import('/static/structure_runtime.js');
    const { pickEntity, project, canvas } = await import('/static/scene_view.js');
    const density = window.devicePixelRatio || 1;
    const points = ids.map(id => {
      const entity = state.workspace.entities.find(item => item.id === id);
      if (!entity) throw new Error(`Entity not found: ${id}`);
      const point = project(entity.position);
      if (!point) throw new Error(`Entity is behind camera: ${id}`);
      return { x: point[0] / density, y: point[1] / density };
    });
    const minX = Math.min(...points.map(point => point.x));
    const maxX = Math.max(...points.map(point => point.x));
    const minY = Math.min(...points.map(point => point.y));
    const maxY = Math.max(...points.map(point => point.y));
    const rect = canvas.getBoundingClientRect();
    for (const margin of [70, 90, 120, 150, 180]) {
      const corners = [
        [{ x: minX - margin, y: minY - margin }, { x: maxX + margin, y: maxY + margin }],
        [{ x: maxX + margin, y: minY - margin }, { x: minX - margin, y: maxY + margin }],
        [{ x: minX - margin, y: maxY + margin }, { x: maxX + margin, y: minY - margin }],
        [{ x: maxX + margin, y: maxY + margin }, { x: minX - margin, y: minY - margin }],
      ];
      for (const [start, end] of corners) {
        start.x = Math.round(start.x);
        start.y = Math.round(start.y);
        end.x = Math.round(end.x);
        end.y = Math.round(end.y);
        const inside = point => point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
        const clearance = [-8, 0, 8].every(dx => [-8, 0, 8].every(dy => !pickEntity(start.x + dx, start.y + dy)));
        if (inside(start) && inside(end) && document.elementFromPoint(start.x, start.y) === canvas && clearance) {
          return { start, end };
        }
      }
    }
    throw new Error('No empty selection-box corner found around requested Entities');
  }, entityIds);
}

function vectorChanged(before, after, epsilon = 1e-5) {
  return before.some((value, index) => Math.abs(value - after[index]) > epsilon);
}

test.beforeEach(async ({ page }) => {
  await waitForStructure(page);
});

test('loads the real scene without browser errors and projects text/link contracts', async ({ page }) => {
  await expect(page.locator('#selection')).toHaveText('No selection');

  const projection = await page.evaluate(async () => {
    const { state } = await import('/static/structure_runtime.js');
    const { StructureLinkProjection } = await import('/static/link_projection.js');
    const { StructureRenderBatch } = await import('/static/structure_render_batch.js');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const links = state.workspace.entities.flatMap(owner => owner.properties)
      .filter(property => property.property_type_ref === 'link' && property.value.link_type_ref === 'dependency');
    const slots = StructureLinkProjection.slots();
    const dependencies = links.map(property => {
      const direction = StructureLinkProjection.direction(property);
      const source = state.workspace.entities.find(entity => entity.id === direction.sourceRef);
      const target = state.workspace.entities.find(entity => entity.id === direction.targetRef);
      return {
        sourceRef: direction.sourceRef,
        targetRef: direction.targetRef,
        sourceY: slots.get(`${property.id}:out`)[1],
        targetY: slots.get(`${property.id}:in`)[1],
        sourceNodeY: source.position[1],
        targetNodeY: target.position[1],
      };
    });
    const glyphs = StructureRenderBatch.renderer.store.snapshot().glyphs;
    const billboardFlags = [];
    for (let offset = 13; offset < glyphs.length; offset += 14) billboardFlags.push(glyphs[offset]);
    return { dependencies, billboardFlags };
  });

  expect(projection.dependencies.length).toBeGreaterThan(0);
  for (const dependency of projection.dependencies) {
    expect(dependency.sourceY).toBeGreaterThan(dependency.sourceNodeY);
    expect(dependency.targetY).toBeLessThan(dependency.targetNodeY);
  }
  expect(projection.billboardFlags).toContain(0);
  expect(projection.billboardFlags).toContain(1);
});

test('click and Ctrl-click toggle the actual Entity selection', async ({ page }) => {
  const json = await entityPoint(page, 'JSON_SOURCE');
  const css = await entityPoint(page, 'CSS_TEMPLATE');

  await page.mouse.click(json.x, json.y);
  await expect.poll(() => selectedIds(page)).toEqual(['JSON_SOURCE']);
  await expect(page.locator('#selection')).toContainText('1 selected');
  await expect(page.locator('#selection')).toContainText('JSON_SOURCE');

  await page.keyboard.down('Control');
  await page.mouse.click(css.x, css.y);
  await page.keyboard.up('Control');
  await expect.poll(() => selectedIds(page)).toEqual(['CSS_TEMPLATE', 'JSON_SOURCE']);
  await expect(page.locator('#selection')).toContainText('2 selected');

  await page.keyboard.down('Control');
  await page.mouse.click(css.x, css.y);
  await page.keyboard.up('Control');
  await expect.poll(() => selectedIds(page)).toEqual(['JSON_SOURCE']);
});

test('Ctrl-drag box toggles projected Entity centers', async ({ page }) => {
  const { start, end } = await emptySelectionRect(page, ['JSON_SOURCE', 'CSS_TEMPLATE']);

  await page.keyboard.down('Control');
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await expect(page.locator('#selectionBox')).toBeVisible();
  await page.mouse.up();
  await page.keyboard.up('Control');

  await expect.poll(() => selectedIds(page)).toEqual(['CSS_TEMPLATE', 'JSON_SOURCE']);
  await expect(page.locator('#status')).toHaveText('box toggled 2 nodes');
  await expect(page.locator('#selectionBox')).toBeHidden();
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('orbit, pan, wheel and keyboard controls mutate the real camera', async ({ page }) => {
  const point = await emptyCanvasPoint(page);

  const beforeOrbit = await cameraSnapshot(page);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(point.x + 90, point.y - 55, { steps: 8 });
  await page.mouse.up({ button: 'right' });
  const afterOrbit = await cameraSnapshot(page);
  expect(vectorChanged(beforeOrbit.position, afterOrbit.position)).toBe(true);

  const beforePan = afterOrbit;
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 80, point.y + 35, { steps: 8 });
  await page.mouse.up();
  const afterPan = await cameraSnapshot(page);
  expect(vectorChanged(beforePan.reference, afterPan.reference)).toBe(true);

  const beforeWheel = afterPan;
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, 600);
  const afterWheel = await cameraSnapshot(page);
  expect(vectorChanged(beforeWheel.position, afterWheel.position)).toBe(true);

  const beforeKeyboard = afterWheel;
  await page.keyboard.down('w');
  await page.waitForTimeout(160);
  await page.keyboard.up('w');
  const afterKeyboard = await cameraSnapshot(page);
  expect(vectorChanged(beforeKeyboard.position, afterKeyboard.position)).toBe(true);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('dragging the X gizmo moves the selected Entity on X only', async ({ page }) => {
  const renderer = await entityPoint(page, 'RENDERER');
  await page.mouse.click(renderer.x, renderer.y);
  await expect.poll(() => selectedIds(page)).toEqual(['RENDERER']);

  const drag = await page.evaluate(async () => {
    const runtime = await import('/static/structure_runtime.js');
    const view = await import('/static/scene_view.js');
    const center = view.selectionCentroid();
    const length = 1.7 * Math.max(.75, runtime.nodeMasterSize());
    const origin = view.project(center);
    const tip = view.project([center[0] + length, center[1], center[2]]);
    const density = window.devicePixelRatio || 1;
    const start = {
      x: (origin[0] + (tip[0] - origin[0]) * .72) / density,
      y: (origin[1] + (tip[1] - origin[1]) * .72) / density,
    };
    const dx = (tip[0] - origin[0]) / density;
    const dy = (tip[1] - origin[1]) / density;
    const magnitude = Math.hypot(dx, dy);
    return { start, unit: { x: dx / magnitude, y: dy / magnitude } };
  });
  const before = await page.evaluate(async () => {
    const { state } = await import('/static/structure_runtime.js');
    return [...state.workspace.entities.find(entity => entity.id === 'RENDERER').position];
  });

  await page.mouse.move(drag.start.x, drag.start.y);
  await page.mouse.down();
  await page.mouse.move(drag.start.x + drag.unit.x * 140, drag.start.y + drag.unit.y * 140, { steps: 12 });
  await page.mouse.up();

  const after = await page.evaluate(async () => {
    const { state } = await import('/static/structure_runtime.js');
    return [...state.workspace.entities.find(entity => entity.id === 'RENDERER').position];
  });
  expect(after[0]).not.toBe(before[0]);
  expect(after[1]).toBe(before[1]);
  expect(after[2]).toBe(before[2]);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('StructureTree hierarchy supports surgical depth, selection depth and four-way navigation', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const runtime = await import('/static/structure_runtime.js');
    const { RepositoryProjectionScene } = await import('/static/repository_projection_scene.js');
    const previousActive = runtime.state.activeProjectionId;
    const previousSelected = new Set(runtime.state.selectedProjectionIds);
    const model = {
      kind: 'repository_projection_model',
      adapter: 'structure-tree',
      source_id: 'repo:test',
      active_hierarchy_id: 'repository_structure',
      files: [],
      summary: {},
      links: [
        { projection_id: 'h1', link_kind: 'hierarchy', hierarchy_id: 'repository_structure', source_projection_id: 'p-rootdir', target_projection_id: 'p-subdir' },
        { projection_id: 'h2', link_kind: 'hierarchy', hierarchy_id: 'repository_structure', source_projection_id: 'p-subdir', target_projection_id: 'p-deep' },
        { projection_id: 'h3', link_kind: 'hierarchy', hierarchy_id: 'repository_structure', source_projection_id: 'p-subdir', target_projection_id: 'p-peer' },
        { projection_id: 'd1', link_kind: 'dependency', source_projection_id: 'p-entry', target_projection_id: 'p-deep' },
        { projection_id: 'd2', link_kind: 'dependency', source_projection_id: 'p-deep', target_projection_id: 'p-dep1' },
        { projection_id: 'd3', link_kind: 'dependency', source_projection_id: 'p-dep1', target_projection_id: 'p-dep2' },
        { projection_id: 'd4', link_kind: 'dependency', source_projection_id: 'p-consumer1', target_projection_id: 'p-entry' },
        { projection_id: 'd5', link_kind: 'dependency', source_projection_id: 'p-consumer2', target_projection_id: 'p-consumer1' },
      ],
      nodes: [
        { projection_id: 'p-entry', canonical_ref: 'FILE::AIGMos.py', source_kind: 'code_file', source_path: 'AIGMos.py', label: 'AIGMos.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 0, order: 0 } },
        { projection_id: 'p-rootdir', structural_ref: 'DIR::system', source_kind: 'code_directory', source_path: 'system', label: 'system', structural_kind: 'directory', layout_slot: { group: 0, depth: 0, order: 1 } },
        { projection_id: 'p-subdir', structural_ref: 'DIR::system/core', source_kind: 'code_directory', source_path: 'system/core', label: 'core', structural_kind: 'directory', layout_slot: { group: 0, depth: 1, order: 2 } },
        { projection_id: 'p-deep', canonical_ref: 'FILE::system/core/run.py', source_kind: 'code_file', source_path: 'system/core/run.py', label: 'run.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 2, order: 3 } },
        { projection_id: 'p-peer', canonical_ref: 'FILE::system/core/peer.py', source_kind: 'code_file', source_path: 'system/core/peer.py', label: 'peer.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 2, order: 4 } },
        { projection_id: 'p-dep1', canonical_ref: 'FILE::dep1.py', source_kind: 'code_file', source_path: 'dep1.py', label: 'dep1.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 0, order: 5 } },
        { projection_id: 'p-dep2', canonical_ref: 'FILE::dep2.py', source_kind: 'code_file', source_path: 'dep2.py', label: 'dep2.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 0, order: 6 } },
        { projection_id: 'p-consumer1', canonical_ref: 'FILE::consumer1.py', source_kind: 'code_file', source_path: 'consumer1.py', label: 'consumer1.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 0, order: 7 } },
        { projection_id: 'p-consumer2', canonical_ref: 'FILE::consumer2.py', source_kind: 'code_file', source_path: 'consumer2.py', label: 'consumer2.py', structural_kind: 'code_entity', layout_slot: { group: 0, depth: 0, order: 8 } },
      ],
      hierarchies: [{
        hierarchy_id: 'repository_structure', label: 'StructureTree', kind: 'structural', default: true,
        memberships: [
          { member_ref: 'FILE::AIGMos.py', parent_ref: null, order: 0 },
          { member_ref: 'DIR::system', parent_ref: null, order: 1 },
          { member_ref: 'DIR::system/core', parent_ref: 'DIR::system', order: 2 },
          { member_ref: 'FILE::system/core/run.py', parent_ref: 'DIR::system/core', order: 3 },
          { member_ref: 'FILE::system/core/peer.py', parent_ref: 'DIR::system/core', order: 4 },
          { member_ref: 'FILE::dep1.py', parent_ref: null, order: 5 },
          { member_ref: 'FILE::dep2.py', parent_ref: null, order: 6 },
          { member_ref: 'FILE::consumer1.py', parent_ref: null, order: 7 },
          { member_ref: 'FILE::consumer2.py', parent_ref: null, order: 8 },
        ],
      }],
    };

    RepositoryProjectionScene.setHierarchyLevelCount(model, 1);
    RepositoryProjectionScene.setSelectionDepth(model, 1);
    runtime.state.activeProjectionId = 'p-entry';
    runtime.state.selectedProjectionIds.clear();
    runtime.state.selectedProjectionIds.add('p-entry');
    const focus = RepositoryProjectionScene.dependencyFocus(model, 'p-entry');
    const scene = RepositoryProjectionScene.buildScene(model);
    const positions = Object.fromEntries(scene.nodes.map(node => [node.projection_id, node.position]));
    const left = RepositoryProjectionScene.hierarchyNavigationTarget(model, 'p-peer', 'left', { preview: true });
    const right = RepositoryProjectionScene.hierarchyNavigationTarget(model, 'p-deep', 'right', { preview: true });
    const up = RepositoryProjectionScene.hierarchyNavigationTarget(model, 'p-subdir', 'up', { preview: true });
    const down = RepositoryProjectionScene.hierarchyNavigationTarget(model, 'p-deep', 'down', { preview: true });

    runtime.state.activeProjectionId = previousActive;
    runtime.state.selectedProjectionIds.clear();
    for (const id of previousSelected) runtime.state.selectedProjectionIds.add(id);

    return {
      hierarchyDepth: model.hierarchy_view.hierarchy_depth,
      selectionDepth: model.hierarchy_view.selection_depth,
      visibleIds: scene.nodes.map(node => node.projection_id),
      focusIds: [...focus.ids],
      upDepth: Object.fromEntries(focus.upDepthById),
      downDepth: Object.fromEntries(focus.downDepthById),
      positions,
      left,
      right,
      up,
      down,
    };
  });

  expect(result.hierarchyDepth).toBe(1);
  expect(result.selectionDepth).toBe(1);
  expect(result.focusIds).toContain('p-entry');
  expect(result.focusIds).toContain('p-deep');
  expect(result.focusIds).not.toContain('p-dep1');
  expect(result.focusIds).toContain('p-consumer1');
  expect(result.focusIds).toContain('p-consumer2');
  expect(result.downDepth['p-consumer2']).toBe(2);
  expect(result.upDepth['p-deep']).toBe(1);
  expect(result.visibleIds).toContain('p-consumer2');
  expect(result.visibleIds).toContain('p-deep');
  expect(result.positions['p-deep'][1]).toBeGreaterThan(result.positions['p-entry'][1]);
  expect(result.positions['p-consumer1'][1]).toBeLessThan(result.positions['p-entry'][1]);
  expect(result.left).toBe('p-deep');
  expect(result.right).toBe('p-peer');
  expect(result.up).toBe('p-deep');
  expect(result.down).toBe('p-subdir');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('layout slots and containment links do not fabricate StructureTree hierarchy evidence', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const runtime = await import('/static/structure_runtime.js');
    const { RepositoryProjectionScene } = await import('/static/repository_projection_scene.js');
    const previousActive = runtime.state.activeProjectionId;
    const previousSelected = new Set(runtime.state.selectedProjectionIds);
    const model = {
      kind: 'repository_projection_model',
      source_id: 'repo:test',
      files: [{ path: 'a.json' }],
      summary: {},
      nodes: [
        { projection_id: 'file', source_kind: 'canonical_contract', source_path: 'a.json', label: 'a.json', structural_kind: 'file', layout_slot: { group: 0, depth: 0, order: 0 } },
        { projection_id: 'entity', source_kind: 'canonical_contract', source_path: 'a.json', label: 'Entity', structural_kind: 'entity', layout_slot: { group: 0, depth: 1, order: 1 } },
        { projection_id: 'property', source_kind: 'canonical_contract', source_path: 'a.json', label: 'Property', structural_kind: 'data', layout_slot: { group: 0, depth: 2, order: 2 } },
      ],
      links: [
        { projection_id: 'c1', link_kind: 'contains', source_projection_id: 'file', target_projection_id: 'entity' },
        { projection_id: 'c2', link_kind: 'owns_property', source_projection_id: 'entity', target_projection_id: 'property' },
      ],
    };
    const defs = RepositoryProjectionScene.hierarchyDefinitions(model);
    const index = RepositoryProjectionScene.hierarchyIndex(model);
    runtime.state.activeProjectionId = null;
    runtime.state.selectedProjectionIds.clear();
    const visible = [...RepositoryProjectionScene.visibleProjectionIds(model)];
    runtime.state.activeProjectionId = previousActive;
    runtime.state.selectedProjectionIds.clear();
    for (const id of previousSelected) runtime.state.selectedProjectionIds.add(id);
    return { defs, hasIndex: Boolean(index), visible };
  });

  expect(result.defs).toEqual([]);
  expect(result.hasIndex).toBe(false);
  expect(result.visible.sort()).toEqual(['entity', 'file', 'property']);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
