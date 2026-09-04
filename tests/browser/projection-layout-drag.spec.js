import { test, expect } from '@playwright/test';

async function waitForStructure(page) {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
}

test('hierarchy 2D is a strict non-overlapping tree while flexible 2D may use Z', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { ProjectionViewModes } = await import('/static/projection_view_modes.js');
    const half = [.45, .45, .45];
    const scene = {
      active_hierarchy_id: 'repository_structure',
      nodes: [
        { projection_id: 'root', label: 'Root', structural_kind: 'directory', position: [0, 0, 0], half_size: half },
        { projection_id: 'branch', label: 'Branch', structural_kind: 'directory', position: [0, 0, 0], half_size: half },
        { projection_id: 'leaf-a', label: 'Leaf A', structural_kind: 'code_entity', position: [0, 0, 0], half_size: half },
        { projection_id: 'leaf-b', label: 'Leaf B', structural_kind: 'code_entity', position: [0, 0, 0], half_size: half },
        { projection_id: 'peer', label: 'Peer', structural_kind: 'code_entity', position: [0, 0, 0], half_size: half },
      ],
      links: [
        { projection_id: 'h1', hierarchy_id: 'repository_structure', link_kind: 'hierarchy', source_projection_id: 'root', target_projection_id: 'branch' },
        { projection_id: 'h2', hierarchy_id: 'repository_structure', link_kind: 'hierarchy', source_projection_id: 'branch', target_projection_id: 'leaf-a' },
        { projection_id: 'h3', hierarchy_id: 'repository_structure', link_kind: 'hierarchy', source_projection_id: 'branch', target_projection_id: 'leaf-b' },
        { projection_id: 'h4', hierarchy_id: 'repository_structure', link_kind: 'hierarchy', source_projection_id: 'root', target_projection_id: 'peer' },
      ],
    };
    const tree = ProjectionViewModes.apply(scene, 'structure', '2d');
    const flexible = ProjectionViewModes.apply(scene, 'path_space', '2d');
    return {
      treePlanarity: tree.view_planarity,
      tree: Object.fromEntries(tree.nodes.map(node => [node.projection_id, node.position])),
      flexiblePlanarity: flexible.view_planarity,
      flexibleZ: flexible.nodes.map(node => node.position[2]),
    };
  });

  expect(result.treePlanarity).toBe('strict_2d');
  expect(new Set(Object.values(result.tree).map(point => point[2])).size).toBe(1);
  expect(result.tree.branch[1]).toBeGreaterThan(result.tree.root[1]);
  expect(result.tree['leaf-a'][1]).toBeGreaterThan(result.tree.branch[1]);
  expect(result.tree['leaf-b'][1]).toBeGreaterThan(result.tree.branch[1]);
  expect(result.tree.peer[1]).toBeGreaterThan(result.tree.root[1]);
  expect(result.tree['leaf-a'][0]).not.toBe(result.tree['leaf-b'][0]);

  const points = Object.entries(result.tree);
  for (let left = 0; left < points.length; left++) for (let right = left + 1; right < points.length; right++) {
    const a = points[left][1];
    const b = points[right][1];
    const overlaps = Math.abs(a[0] - b[0]) < 1.32 && Math.abs(a[1] - b[1]) < 1.32;
    expect(overlaps).toBe(false);
  }

  expect(result.flexiblePlanarity).toBe('2.5d_readability');
  expect(new Set(result.flexibleZ.map(value => Math.round(value * 1000) / 1000)).size).toBeGreaterThan(1);
});

test('moving a hierarchy node targets only that node and its deeper subtree', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { WorkspaceSources } = await import('/static/workspace_sources.js');
    const sourceId = 'repo:subtree-test';
    const instanceId = 'projection:repo:subtree-test:primary';
    const model = {
      kind: 'repository_projection_model',
      source_id: sourceId,
      active_hierarchy_id: 'repository_structure',
      nodes: [
        { projection_id: 'root', structural_ref: 'DIR::root', label: 'root', layout_slot: { group: 0, depth: 0, order: 0 } },
        { projection_id: 'branch', structural_ref: 'DIR::root/branch', label: 'branch', layout_slot: { group: 0, depth: 1, order: 1 } },
        { projection_id: 'leaf', structural_ref: 'FILE::root/branch/leaf.py', label: 'leaf', layout_slot: { group: 0, depth: 2, order: 2 } },
        { projection_id: 'peer', structural_ref: 'FILE::root/peer.py', label: 'peer', layout_slot: { group: 0, depth: 1, order: 3 } },
      ],
      links: [],
      hierarchies: [{
        hierarchy_id: 'repository_structure', label: 'StructureTree', kind: 'directory', default: true,
        memberships: [
          { member_ref: 'DIR::root', parent_ref: null, order: 0 },
          { member_ref: 'DIR::root/branch', parent_ref: 'DIR::root', order: 1 },
          { member_ref: 'FILE::root/branch/leaf.py', parent_ref: 'DIR::root/branch', order: 2 },
          { member_ref: 'FILE::root/peer.py', parent_ref: 'DIR::root', order: 3 },
        ],
      }],
      available_hierarchies: [{ hierarchy_id: 'repository_structure', label: 'StructureTree', kind: 'directory', default: true }],
      summary: {},
    };
    const instance = {
      id: instanceId,
      abstraction_kind: 'projection',
      source_id: sourceId,
      hierarchy_id: 'repository_structure',
      root_projection_id: 'root',
      depth: null,
      dimensionality: '2d',
      view_mode: 'structure',
      translation: [0, 0, 0],
      rotation_deg: [0, 0, 0],
      primary: true,
      detached: false,
      order: 0,
      last_child_by_parent: {},
      last_parent_by_child: {},
      hierarchy_node_offsets: {},
    };

    WorkspaceSources.projections.set(sourceId, model);
    WorkspaceSources.projectionInstances.set(instanceId, instance);
    try {
      const before = WorkspaceSources.hierarchySubtreeDragState(instanceId, 'branch');
      WorkspaceSources.setHierarchyNodeOffsets(instanceId, before.map(item => ({
        source_projection_id: item.source_projection_id,
        offset: [2, 0, 0],
      })));
      const branchAfter = WorkspaceSources.hierarchySubtreeDragState(instanceId, 'branch');
      const rootAfter = WorkspaceSources.hierarchySubtreeDragState(instanceId, 'root');
      return {
        beforeIds: before.map(item => item.source_projection_id).sort(),
        branchOffsets: Object.fromEntries(branchAfter.map(item => [item.source_projection_id, item.offset])),
        rootOffsets: Object.fromEntries(rootAfter.map(item => [item.source_projection_id, item.offset])),
      };
    } finally {
      WorkspaceSources.projectionInstances.delete(instanceId);
      WorkspaceSources.projections.delete(sourceId);
    }
  });

  expect(result.beforeIds).toEqual(['branch', 'leaf']);
  expect(result.branchOffsets.branch).toEqual([2, 0, 0]);
  expect(result.branchOffsets.leaf).toEqual([2, 0, 0]);
  expect(result.rootOffsets.root).toEqual([0, 0, 0]);
  expect(result.rootOffsets.peer).toEqual([0, 0, 0]);
  expect(result.rootOffsets.branch).toEqual([2, 0, 0]);
  expect(result.rootOffsets.leaf).toEqual([2, 0, 0]);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});
