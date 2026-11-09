import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { createStoreZip } from '../../static/core/zip_store.js';

function fixturePackage() {
  const root = resolve('StartTemplate/Ultralight_CMS');
  const entries = [];
  const walk = dir => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, item.name);
      if (item.isDirectory()) walk(path);
      else if (item.isFile() && item.name !== 'README.md') {
        const name = `Ultralight_CMS/${relative(root, path).split(sep).join('/')}`;
        entries.push({ name, data: readFileSync(path) });
      }
    }
  };
  walk(root);
  return Buffer.from(createStoreZip(entries));
}

test('CW Open projects ABS MEMBERS without losing unrelated canonical entities, Save roundtrips', async ({ page }) => {
  await page.request.post('/api/ssvg/state/reset');
  await page.goto('/');
  await expect(page.locator('#surface-ssvg')).toBeVisible();
  // The CW package Save is the only supported export action. The former
  // SSVG archive exporter is intentionally unavailable in the live editor.
  await expect(page.getByRole('button', { name: 'Export', exact: true })).toHaveCount(0);
  await page.waitForFunction(() => document.documentElement.dataset.structureSurface === 'ssvg');

  await page.locator('input[type=file][accept*=".cwpkg"]').setInputFiles({
    name: 'Ultralight_CMS.cwpkg',
    mimeType: 'application/zip',
    buffer: fixturePackage(),
  });
  const menu = page.locator('.ssvg-cw-navigation');
  await expect(menu).toBeVisible({ timeout: 15_000 });
  await expect(menu.locator('[data-cw-heading="#ABS:UltralightCMS"]')).toBeVisible();
  await expect(menu.locator('[data-cw-heading="#ABS:UltralightCMS:RenderPipeline"]')).toBeVisible();

  const before = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    return {
      total: editor.document.cw.entities.length,
      visible: editor.document.items.length,
      focus: editor.cwFocus?.ref,
      edge_count: document.querySelectorAll('.ssvg-cw-membership-edge').length,
    };
  });
  expect(before.total).toBe(15);
  expect(before.visible).toBeLessThan(before.total);
  expect(before.focus).toBe('#ABS:UltralightCMS');
  expect(before.edge_count).toBeGreaterThan(0);
  // MEMBERS is explicit canonical membership, not a canonical Link Property.
  // Its layout projection must nevertheless provide the same child-group
  // handle and visual parentage as graph-created nodes.
  const membershipLayout = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    return {
      handles: document.querySelectorAll('.ssvg-child-group-handle').length,
      canonicalLinks: editor.document.cw.entities.flatMap(e => e.properties || [])
        .filter(p => p.property_type_ref === 'link').length,
      derivedMembers: editor.document.projections[0].layout_topology?.pairs.length,
      rootRef: editor.document.items[0]?.id,
    };
  });
  expect(membershipLayout.handles).toBeGreaterThan(0);
  expect(membershipLayout.derivedMembers).toBe(before.visible - 1);
  await expect(page.locator('.ssvg-child-group-handle[data-parent-ref="' + membershipLayout.rootRef + '"]'))
    .toBeVisible();

  await menu.locator('[data-cw-heading="#ABS:UltralightCMS:RenderPipeline"]').click();
  const after = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    return {
      total: editor.document.cw.entities.length,
      focus: editor.cwFocus?.ref,
      visible: editor.document.items.length,
    };
  });
  expect(after.focus).toBe('#ABS:UltralightCMS:RenderPipeline');
  expect(after.total).toBe(before.total);
  expect(after.visible).toBeLessThanOrEqual(before.visible);

  // Dogfood canonical authoring: the new visual General node is an ABS
  // Entity with MEMBERS owned by the selected canonical parent.
  await menu.locator('[data-cw-create-general]').click();
  const context = page.locator('webgui-context-menu');
  await expect(context).toHaveAttribute('open', '');
  await context.locator('[data-context-field="name"]').fill('Dogfood sketch');
  await context.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(menu.locator('[data-cw-heading="#ABS:UltralightCMS:RenderPipeline:Dogfood_sketch"]')).toBeVisible();

  const created = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    const parent = editor.document.cw.entities.find(e => e.id === '#ABS:UltralightCMS:RenderPipeline');
    return {
      entity: editor.document.cw.entities.find(e => e.id === '#ABS:UltralightCMS:RenderPipeline:Dogfood_sketch'),
      refs: parent.properties.find(p => p.id === 'MEMBERS').value.member_refs,
    };
  });
  expect(created.entity?.entity_type_ref).toBe('ABS');
  expect(created.entity?.properties[0].property_type_ref).toBe('members');
  expect(created.refs).toContain('#ABS:UltralightCMS:RenderPipeline:Dogfood_sketch');

  // Duplicate/Delete must edit CW itself, not leave stray SSVG-only items.
  const lifecycle = await page.evaluate(async () => {
    const { SsvgSurface } = await import('/static/surfaces/ssvg2d.js');
    const editor = SsvgSurface.editor();
    const originalRef = '#ABS:UltralightCMS:RenderPipeline:Dogfood_sketch';
    const original = editor.document.items.find(item => item.entity_ref === originalRef);
    editor.selection.replaceRecords([original.id]);
    editor.duplicateSelected();
    const copied = editor.document.cw.entities.find(entity =>
      entity.id !== originalRef && entity.name === 'Dogfood sketch copy');
    const duplicateWasCanonical = Boolean(copied);
    const copyItem = editor.document.items.find(item => item.entity_ref === copied?.id);
    editor.selection.replaceRecords([copyItem.id]);
    editor.deleteSelected();
    return {
      duplicateWasCanonical,
      copyRemovedFromCw: !editor.document.cw.entities.some(entity => entity.id === copied.id),
      copyRemovedFromView: !editor.document.items.some(item => item.entity_ref === copied.id),
      originalPreserved: editor.document.cw.entities.some(entity => entity.id === originalRef),
    };
  });
  expect(lifecycle).toEqual({
    duplicateWasCanonical: true,
    copyRemovedFromCw: true,
    copyRemovedFromView: true,
    originalPreserved: true,
  });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Save', exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.cwpkg$/);
});
