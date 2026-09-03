import { test, expect } from '@playwright/test';

test('shared projection language keeps Events left, Properties right and Event sockets on directional rows', async ({ page }) => {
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
  expect(result.outY).toBeGreaterThan(result.node.position[1] + result.node.half_size[1]);
  expect(result.inY).toBeLessThan(result.node.position[1] - result.node.half_size[1]);
  expect(result.eventSocketRadius).toBeGreaterThan(0);
});
