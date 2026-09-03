import { test, expect } from '@playwright/test';

test('Repo dependency Links use the shared Structure mute policy', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');

  const result = await page.evaluate(async () => {
    const { ProjectionVisibility } = await import('/static/projection_visibility.js');
    const { WorkspaceSources } = await import('/static/workspace_sources.js');
    const scene = {
      kind: 'repository_renderer_scene',
      links: [
        { projection_id: 'dependency', link_kind: 'dependency' },
        { projection_id: 'relation', link_kind: 'relation' },
      ],
    };

    ProjectionVisibility.setLinkTypeVisible('dependency', false);
    const muted = WorkspaceSources.applySharedProjectionVisibility(scene).links.map(link => link.projection_id);
    ProjectionVisibility.setLinkTypeVisible('dependency', true);
    const restored = WorkspaceSources.applySharedProjectionVisibility(scene).links.map(link => link.projection_id);

    return { muted, restored };
  });

  expect(result.muted).not.toContain('dependency');
  expect(result.muted).toContain('relation');
  expect(result.restored).toContain('dependency');
  expect(result.restored).toContain('relation');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('Repo Nodes, dependency sockets and colors use the shared Structure projection language', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { ProjectionLanguage } = await import('/static/projection_language.js');
    const { RepositoryProjectionRenderer } = await import('/static/repository_projection_renderer.js');
    const scene = {
      kind: 'repository_renderer_scene',
      source_id: 'repo:test',
      nodes: [
        { projection_id: 'dependent', label: 'dependent.py', position: [0, 0, 0], half_size: [.9, .4, .2], semantic_status: 'code' },
        { projection_id: 'dependency', label: 'dependency.py', position: [0, 3, 0], half_size: [.9, .4, .2], semantic_status: 'code' },
      ],
      links: [
        { projection_id: 'dep-link', link_kind: 'dependency', semantic_status: 'code', source_projection_id: 'dependent', target_projection_id: 'dependency' },
      ],
      summary: {},
    };
    const render = RepositoryProjectionRenderer.buildRenderState(scene);
    const link = render.links[0];
    const dependent = render.nodes.find(node => node.projection_id === 'dependent');
    const dependency = render.nodes.find(node => node.projection_id === 'dependency');
    const events = ProjectionLanguage.eventSideItemLayout(dependent, [{ label: 'run', coverage: 'MATERIALIZED' }]);
    const props = ProjectionLanguage.propertySideItemLayout(dependent, [{ label: 'DATA', property_type_ref: 'data' }]);
    return {
      nodeHalf: dependent.half_size,
      expectedHalf: ProjectionLanguage.nodeHalfScale(),
      start: link.start,
      end: link.end,
      dependencyCenter: dependency.position,
      dependentCenter: dependent.position,
      repoColor: ProjectionLanguage.linkTypeRgb('dependency', 'base'),
      authoredColor: (await import('/static/link_projection.js')).StructureLinkProjection.typeRgb('dependency', 'base'),
      eventX: events[0].center[0],
      propX: props[0].center[0],
      nodeX: dependent.position[0],
    };
  });

  expect(result.nodeHalf).toEqual(result.expectedHalf);
  expect(result.start[1]).toBeGreaterThan(result.dependencyCenter[1]);
  expect(result.end[1]).toBeLessThan(result.dependentCenter[1]);
  expect(result.repoColor).toEqual(result.authoredColor);
  expect(result.eventX).toBeLessThan(result.nodeX);
  expect(result.propX).toBeGreaterThan(result.nodeX);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
