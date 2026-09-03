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
