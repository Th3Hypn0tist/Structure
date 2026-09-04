import { test, expect } from '@playwright/test';

test('shared projection language keeps Events left, Properties right and Event OUT below / IN above', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { ProjectionLanguage } = await import('/static/projection_language.js');
    const node = {
      id: 'N', projection_id: 'N', position: [10, 20, 3], half_size: ProjectionLanguage.nodeHalfScale(),
    };
    const events = ProjectionLanguage.eventSideItemLayout(node, [{ label: 'E' }]);
    const props = ProjectionLanguage.propertyPanelLayout(node, [{ label: 'P', property_type_ref: 'data' }], { collapsed: false });
    const propsCollapsed = ProjectionLanguage.propertyPanelLayout(node, [{ label: 'P', property_type_ref: 'data' }], { collapsed: true });
    const sockets = ProjectionLanguage.eventSocketRowLayout(node, true);
    return {
      node,
      eventX: events[0].center[0],
      propertyX: props.center[0],
      propertyExpandedCenter: props.expandedCenter,
      propertyCollapsedCenter: propsCollapsed.center,
      propertyCollapsed: propsCollapsed.collapsed,
      outY: sockets.outCenter[1],
      inY: sockets.inCenter[1],
      eventSocketRadius: sockets.halfScale[0],
    };
  });

  expect(result.eventX).toBeLessThan(result.node.position[0] - result.node.half_size[0]);
  expect(result.propertyX).toBeGreaterThan(result.node.position[0] + result.node.half_size[0]);
  expect(result.propertyCollapsed).toBe(true);
  expect(result.propertyCollapsedCenter[0]).toBeGreaterThan(result.node.position[0] + result.node.half_size[0]);
  expect(result.propertyExpandedCenter[0]).toBeGreaterThan(result.node.position[0] + result.node.half_size[0]);
  expect(result.outY).toBeLessThan(result.node.position[1] - result.node.half_size[1]);
  expect(result.inY).toBeGreaterThan(result.node.position[1] + result.node.half_size[1]);
  expect(result.eventSocketRadius).toBeGreaterThan(0);
});

test('Path Space keeps every projected position as a numeric 3-vector in 2D and 3D', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { ProjectionViewModes } = await import('/static/projection_view_modes.js');
    const scene = {
      nodes: [
        { projection_id: 'root', label: 'Root', structural_kind: 'directory', position: [2, 4, 6] },
        { projection_id: 'child-a', label: 'A', structural_kind: 'code_entity', position: [5, 8, 6] },
        { projection_id: 'child-b', label: 'B', structural_kind: 'code_entity', position: [-1, 8, 6] },
      ],
      links: [
        { link_kind: 'hierarchy', source_projection_id: 'root', target_projection_id: 'child-a' },
        { link_kind: 'hierarchy', source_projection_id: 'root', target_projection_id: 'child-b' },
      ],
    };
    const twoD = ProjectionViewModes.apply(scene, 'path_space', '2d');
    const threeD = ProjectionViewModes.apply(scene, 'path_space', '3d');
    const snapshot = projected => projected.nodes.map(node => ({
      id: node.projection_id,
      position: node.position,
      isArray: Array.isArray(node.position),
      finite: Array.isArray(node.position) && node.position.length === 3 && node.position.every(Number.isFinite),
    }));
    return { twoD: snapshot(twoD), threeD: snapshot(threeD) };
  });

  for (const mode of [result.twoD, result.threeD]) {
    expect(mode.map(node => node.id).sort()).toEqual(['child-a', 'child-b', 'root']);
    for (const node of mode) {
      expect(node.isArray).toBe(true);
      expect(node.position).toHaveLength(3);
      expect(node.finite).toBe(true);
    }
  }
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
