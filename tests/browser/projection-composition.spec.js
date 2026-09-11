import { test, expect } from '@playwright/test';

async function waitForStructure(page) {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
}

function scene(id, collapseEqual, nodes, links = []) {
  return {
    kind: 'repository_renderer_scene',
    projection_instance_id: id,
    projection_abstraction: { id, collapse_equal: collapseEqual },
    nodes: nodes.map(node => ({ projection_instance_id: id, ...node })),
    links: links.map(link => ({ projection_instance_id: id, ...link })),
  };
}

test('== collapses only exact canonical identity at the midpoint and leaves other nodes fixed', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { ProjectionComposition } = await import('/static/projection_composition.js');
    const makeScene = (id, collapseEqual, nodes, links = []) => ({
      kind: 'repository_renderer_scene',
      projection_instance_id: id,
      projection_abstraction: { id, collapse_equal: collapseEqual },
      nodes: nodes.map(node => ({ projection_instance_id: id, ...node })),
      links: links.map(link => ({ projection_instance_id: id, ...link })),
    });
    const a = makeScene('A', true, [
      { projection_id: 'A::parser', canonical_ref: '#FILE:system:parser', label: 'parser', position: [0, 0, 0] },
      { projection_id: 'A::peer', canonical_ref: '#FILE:system:peer', label: 'peer', position: [3, 4, 5] },
      { projection_id: 'A::abs', canonical_ref: '#ABS:Runtime:Parser', label: 'abs', position: [1, 1, 1] },
    ], [
      { projection_id: 'A::dep', link_kind: 'dependency', source_projection_id: 'A::peer', target_projection_id: 'A::parser' },
    ]);
    const b = makeScene('B', true, [
      { projection_id: 'B::parser', canonical_ref: '#FILE:system:parser', label: 'parser', position: [10, 2, 4] },
      { projection_id: 'B::doc', canonical_ref: '#DOC:Architecture:Parser', label: 'doc', position: [7, 8, 9] },
    ]);
    const inputSnapshot = JSON.stringify([a, b]);
    const composed = ProjectionComposition.composeExactIdentityScenes([a, b]);
    const owner = composed.find(item => item.nodes.some(node => node.merged_projection_identity));
    const merged = owner.nodes.find(node => node.merged_projection_identity);
    const aScene = composed.find(item => item.projection_instance_id === 'A');
    return {
      inputUnchanged: JSON.stringify([a, b]) === inputSnapshot,
      mergedIdentity: merged?.canonical_ref,
      mergedPosition: merged?.position,
      latentPositions: merged?.latent_projection_positions.map(item => item.position),
      originalParserCount: composed.flatMap(item => item.nodes).filter(node => !node.render_endpoint_proxy && node.canonical_ref === '#FILE:system:parser' && !node.merged_projection_identity).length,
      mergedDrawCount: composed.flatMap(item => item.nodes).filter(node => node.merged_projection_identity && !node.render_endpoint_proxy).length,
      peerPosition: aScene.nodes.find(node => node.canonical_ref === '#FILE:system:peer')?.position,
      differentFamiliesRemain: composed.flatMap(item => item.nodes).filter(node => ['#ABS:Runtime:Parser', '#DOC:Architecture:Parser'].includes(node.canonical_ref) && !node.render_endpoint_proxy).map(node => node.canonical_ref).sort(),
      dependencyTargetIsMerged: aScene.links.find(link => link.projection_id === 'A::dep')?.target_projection_id === merged?.projection_id,
    };
  });

  expect(result.inputUnchanged).toBe(true);
  expect(result.mergedIdentity).toBe('#FILE:system:parser');
  expect(result.mergedPosition).toEqual([5, 1, 2]);
  expect(result.latentPositions).toEqual([[0, 0, 0], [10, 2, 4]]);
  expect(result.originalParserCount).toBe(0);
  expect(result.mergedDrawCount).toBe(1);
  expect(result.peerPosition).toEqual([3, 4, 5]);
  expect(result.differentFamiliesRemain).toEqual(['#ABS:Runtime:Parser', '#DOC:Architecture:Parser']);
  expect(result.dependencyTargetIsMerged).toBe(true);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('== is participation-scoped and OFF restores independent render nodes', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { ProjectionComposition } = await import('/static/projection_composition.js');
    const makeScene = (id, collapseEqual, x) => ({
      kind: 'repository_renderer_scene',
      projection_instance_id: id,
      projection_abstraction: { id, collapse_equal: collapseEqual },
      nodes: [{ projection_id: `${id}::same`, projection_instance_id: id, canonical_ref: '#FILE:same', position: [x, 0, 0] }],
      links: [],
    });
    const oneOn = ProjectionComposition.composeExactIdentityScenes([makeScene('A', true, 0), makeScene('B', false, 10)]);
    const bothOn = ProjectionComposition.composeExactIdentityScenes([makeScene('A', true, 0), makeScene('B', true, 10)]);
    const bothOff = ProjectionComposition.composeExactIdentityScenes([makeScene('A', false, 0), makeScene('B', false, 10)]);
    const count = scenes => scenes.flatMap(scene => scene.nodes).filter(node => !node.render_endpoint_proxy).length;
    return {
      oneOnDrawNodes: count(oneOn),
      bothOnDrawNodes: count(bothOn),
      bothOffDrawNodes: count(bothOff),
      bothOffPositions: bothOff.flatMap(scene => scene.nodes).map(node => node.position),
    };
  });

  expect(result.oneOnDrawNodes).toBe(2);
  expect(result.bothOnDrawNodes).toBe(1);
  expect(result.bothOffDrawNodes).toBe(2);
  expect(result.bothOffPositions).toEqual([[0, 0, 0], [10, 0, 0]]);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('== never merges projection-only structural refs', async ({ page }) => {
  await waitForStructure(page);

  const result = await page.evaluate(async () => {
    const { ProjectionComposition } = await import('/static/projection_composition.js');
    const make = id => ({
      kind: 'repository_renderer_scene',
      projection_instance_id: id,
      projection_abstraction: { id, collapse_equal: true },
      nodes: [{ projection_id: `${id}::root`, projection_instance_id: id, structural_ref: 'ST_ROOT::same', position: [0, 0, 0] }],
      links: [],
    });
    return ProjectionComposition.composeExactIdentityScenes([make('A'), make('B')])
      .flatMap(scene => scene.nodes)
      .filter(node => !node.render_endpoint_proxy).length;
  });

  expect(result).toBe(2);
});
