import { test, expect } from '@playwright/test';

async function waitForStructure(page) {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
}

test('StructureTree scene keeps structural navigation and canonical relation overlays over the same nodes', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { RepositoryProjectionScene } = await import('/static/repository_projection_scene.js');
    const model = {
      kind: 'repository_projection_model',
      source_id: 'cw:test',
      active_hierarchy_id: 'structure_tree',
      nodes: [
        { projection_id: 'root', structural_ref: 'ST_ROOT::cw:test', label: 'root', layout_slot: { group: 0, depth: 0, order: 0 } },
        { projection_id: 'file-a', canonical_ref: '#FILE:a', identity_ref: '#FILE:a', label: 'a', cw_property_refs: ['DEP_A_B'], layout_slot: { group: 0, depth: 1, order: 1 } },
        { projection_id: 'file-b', canonical_ref: '#FILE:b', identity_ref: '#FILE:b', label: 'b', cw_property_refs: ['FUNC_B'], layout_slot: { group: 0, depth: 1, order: 2 } },
      ],
      links: [
        { projection_id: 'st-a', source_projection_id: 'root', target_projection_id: 'file-a', link_kind: 'structure_tree' },
        { projection_id: 'st-b', source_projection_id: 'root', target_projection_id: 'file-b', link_kind: 'structure_tree' },
      ],
      canonical_relation_records: [
        { property_id: 'DEP_A_B', link_type_ref: 'dependency', parent_ref: '#FILE:a', child_ref: '#FILE:b', ruleset_ref: 'RULESET_LINK_DEPENDENCY', semantic_status: 'canonical' },
        { property_id: 'CALL_A_B', link_type_ref: 'function_call', parent_ref: 'DEP_A_B', child_ref: 'FUNC_B', ruleset_ref: 'RULESET_LINK_FUNCTION_CALL', semantic_status: 'canonical' },
      ],
      hierarchies: [{
        hierarchy_id: 'structure_tree', label: 'StructureTree', kind: 'structure_tree', default: true,
        memberships: [
          { member_ref: 'ST_ROOT::cw:test', parent_ref: null, order: 0 },
          { member_ref: '#FILE:a', parent_ref: 'ST_ROOT::cw:test', order: 1 },
          { member_ref: '#FILE:b', parent_ref: 'ST_ROOT::cw:test', order: 2 },
        ],
      }],
      structure_tree: { root_projection_id: 'root' },
      hierarchy_view: { hierarchy_id: 'structure_tree', hierarchy_depth: null, level_count: null, anchor_projection_id: 'root', last_child_by_parent: {}, last_parent_by_child: {} },
      summary: {},
    };
    const scene = RepositoryProjectionScene.buildScene(model, 0);
    return scene.links.map(link => ({
      kind: link.link_kind,
      source: link.source_projection_id,
      target: link.target_projection_id,
      canonical: Boolean(link.canonical_relation),
    }));
  });

  expect(result.filter(link => link.kind === 'structure_tree')).toHaveLength(2);
  expect(result).toContainEqual({ kind: 'dependency', source: 'file-a', target: 'file-b', canonical: true });
  expect(result).toContainEqual({ kind: 'function_call', source: 'file-a', target: 'file-b', canonical: true });
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
