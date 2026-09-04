import { test, expect } from '@playwright/test';

test('one shared node identity can traverse FILE and canonical relation hierarchies', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { RepositoryProjectionScene } = await import('/static/repository_projection_scene.js');
    const model = {
      kind: 'repository_projection_model',
      source_id: 'repo:alias-test',
      active_hierarchy_id: 'repository_structure',
      summary: {},
      nodes: [
        {
          projection_id: 'p-a',
          structural_ref: 'FILE::a.py',
          canonical_binding_ref: 'ENTITY_A',
          identity_aliases: ['FILE::a.py', 'ENTITY_A'],
          source_path: 'a.py',
          label: 'A',
          structural_kind: 'code_entity',
          layout_slot: { group: 0, depth: 0, order: 0 },
        },
        {
          projection_id: 'p-b',
          structural_ref: 'FILE::b.py',
          canonical_binding_ref: 'ENTITY_B',
          identity_aliases: ['FILE::b.py', 'ENTITY_B'],
          source_path: 'b.py',
          label: 'B',
          structural_kind: 'code_entity',
          layout_slot: { group: 0, depth: 1, order: 1 },
        },
      ],
      links: [],
      hierarchies: [
        {
          hierarchy_id: 'repository_structure',
          label: 'StructureTree',
          kind: 'directory',
          default: true,
          memberships: [
            { member_ref: 'FILE::a.py', parent_ref: null, order: 0 },
            { member_ref: 'FILE::b.py', parent_ref: 'FILE::a.py', order: 1 },
          ],
        },
        {
          hierarchy_id: 'cw:ownership',
          label: 'Ownership',
          kind: 'relation_graph',
          relation_type_ref: 'ownership',
          default: false,
          authority: 'canonical_relation',
          directed: true,
          multi_parent: true,
          edges: [
            {
              edge_id: 'OWNER_A_B',
              source_ref: 'ENTITY_A',
              target_ref: 'ENTITY_B',
              parent_ref: 'ENTITY_A',
              child_ref: 'ENTITY_B',
              relation_type_ref: 'ownership',
              ruleset_ref: 'RULESET_LINK_OWNERSHIP',
              authority: 'canonical',
              order: 0,
            },
          ],
        },
      ],
    };

    const repositoryIndex = RepositoryProjectionScene.hierarchyIndex(model);
    const repositoryRefs = {
      a: repositoryIndex.refByProjectionId.get('p-a'),
      b: repositoryIndex.refByProjectionId.get('p-b'),
    };
    const repositoryScene = RepositoryProjectionScene.buildScene(model);

    model.active_hierarchy_id = 'cw:ownership';
    model.hierarchy_view = null;
    const ownershipIndex = RepositoryProjectionScene.hierarchyIndex(model);
    const ownershipRefs = {
      a: ownershipIndex.refByProjectionId.get('p-a'),
      b: ownershipIndex.refByProjectionId.get('p-b'),
    };
    const ownershipScene = RepositoryProjectionScene.buildScene(model);

    return {
      definitions: RepositoryProjectionScene.hierarchyDefinitions(model).map(item => item.hierarchy_id),
      modelNodeIds: model.nodes.map(node => node.projection_id),
      repositoryRefs,
      ownershipRefs,
      repositoryNodeIds: repositoryScene.nodes.map(node => node.projection_id),
      ownershipNodeIds: ownershipScene.nodes.map(node => node.projection_id),
      ownershipLinks: ownershipScene.links.map(link => ({
        id: link.projection_id,
        source: link.source_projection_id,
        target: link.target_projection_id,
        kind: link.link_kind,
      })),
    };
  });

  expect(result.definitions).toContain('repository_structure');
  expect(result.definitions).toContain('cw:ownership');
  expect(result.modelNodeIds.sort()).toEqual(['p-a', 'p-b']);
  expect(result.repositoryRefs).toEqual({ a: 'FILE::a.py', b: 'FILE::b.py' });
  expect(result.ownershipRefs).toEqual({ a: 'ENTITY_A', b: 'ENTITY_B' });
  expect(result.repositoryNodeIds.sort()).toEqual(['p-a', 'p-b']);
  expect(result.ownershipNodeIds.sort()).toEqual(['p-a', 'p-b']);
  expect(result.ownershipLinks).toEqual([
    { id: 'OWNER_A_B', source: 'p-a', target: 'p-b', kind: 'ownership' },
  ]);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
