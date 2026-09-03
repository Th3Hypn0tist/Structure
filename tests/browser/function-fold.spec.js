import { test, expect } from '@playwright/test';

test('Function fold is closed by default and opens on semantic execution touch', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');

  const result = await page.evaluate(async () => {
    const { ProjectionLanguage } = await import('/static/projection_language.js');
    const { FunctionTouchRuntime } = await import('/static/function_touch_runtime.js');
    const { CodeExecutionTouch } = await import('/static/code_execution_touch.js');
    const { state } = await import('/static/structure_runtime.js');

    const node = {
      projection_id: 'p-handler',
      position: [0, 2, 0],
      half_size: ProjectionLanguage.nodeHalfScale(),
      function_surfaces: [
        { label: 'on_select()', function_ref: 'FUNCTION::FILE::handlers.py::abc' },
        { label: 'helper()', function_ref: 'FUNCTION::FILE::handlers.py::def' },
      ],
      event_surfaces: [
        { event_id: 'EVENT::FILE::handlers.py::on_select()', function_ref: 'FUNCTION::FILE::handlers.py::abc' },
      ],
    };
    const model = { nodes: [{ ...node, source_kind: 'code_file', canonical_ref: 'FILE::handlers.py' }] };

    FunctionTouchRuntime.clear();
    const closed = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces);
    const refs = CodeExecutionTouch.begin(model, { event_id: 'EVENT::FILE::handlers.py::on_select()' });
    const open = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces, state.functionTouchRefs);
    CodeExecutionTouch.end(model, { event_id: 'EVENT::FILE::handlers.py::on_select()' });
    const closedAgain = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces, state.functionTouchRefs);

    return {
      refs,
      closed: { expanded: closed.expanded, rows: closed.rows.length, y: closed.center[1] },
      open: { expanded: open.expanded, rows: open.rows.length, touched: open.touched_count, y: open.center[1] },
      closedAgain: { expanded: closedAgain.expanded, rows: closedAgain.rows.length },
      nodeTop: node.position[1] + node.half_size[1],
    };
  });

  expect(result.refs).toEqual(['FUNCTION::FILE::handlers.py::abc']);
  expect(result.closed.expanded).toBe(false);
  expect(result.closed.rows).toBe(0);
  expect(result.open.expanded).toBe(true);
  expect(result.open.rows).toBe(2);
  expect(result.open.touched).toBe(1);
  expect(result.open.y).toBeGreaterThan(result.nodeTop);
  expect(result.closedAgain.expanded).toBe(false);
  expect(result.closedAgain.rows).toBe(0);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('Function fold stays open until the last overlapping execution touch ends', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { FunctionTouchRuntime } = await import('/static/function_touch_runtime.js');
    const { state } = await import('/static/structure_runtime.js');
    const ref = 'FUNCTION::FILE::core.py::run';

    FunctionTouchRuntime.clear();
    FunctionTouchRuntime.begin(ref);
    FunctionTouchRuntime.begin(ref);
    const afterTwoBegins = { active: FunctionTouchRuntime.active(ref), count: FunctionTouchRuntime.manualCount(ref), refs: [...state.functionTouchRefs] };
    FunctionTouchRuntime.end(ref);
    const afterOneEnd = { active: FunctionTouchRuntime.active(ref), count: FunctionTouchRuntime.manualCount(ref), refs: [...state.functionTouchRefs] };
    FunctionTouchRuntime.end(ref);
    const afterLastEnd = { active: FunctionTouchRuntime.active(ref), count: FunctionTouchRuntime.manualCount(ref), refs: [...state.functionTouchRefs] };

    FunctionTouchRuntime.setScope('event-playback', [ref]);
    FunctionTouchRuntime.begin(ref);
    FunctionTouchRuntime.clearScope('event-playback');
    const afterScopeEndsButManualRemains = { active: FunctionTouchRuntime.active(ref), count: FunctionTouchRuntime.manualCount(ref) };
    FunctionTouchRuntime.end(ref);
    const final = { active: FunctionTouchRuntime.active(ref), refs: [...state.functionTouchRefs] };
    return { afterTwoBegins, afterOneEnd, afterLastEnd, afterScopeEndsButManualRemains, final };
  });

  expect(result.afterTwoBegins).toEqual({ active: true, count: 2, refs: ['FUNCTION::FILE::core.py::run'] });
  expect(result.afterOneEnd).toEqual({ active: true, count: 1, refs: ['FUNCTION::FILE::core.py::run'] });
  expect(result.afterLastEnd).toEqual({ active: false, count: 0, refs: [] });
  expect(result.afterScopeEndsButManualRemains).toEqual({ active: true, count: 1 });
  expect(result.final).toEqual({ active: false, refs: [] });
});

test('call/data-flow style touch resolves target interface without using pointer state', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('starter scene loaded');

  const result = await page.evaluate(async () => {
    const { CodeExecutionTouch } = await import('/static/code_execution_touch.js');
    const model = {
      nodes: [{
        source_kind: 'code_file',
        canonical_ref: 'FILE::core.py',
        function_surfaces: [{ label: 'Runtime.run()', function_ref: 'FUNCTION::FILE::core.py::run' }],
      }],
    };
    return CodeExecutionTouch.resolve(model, { target_entity_ref: 'FILE::core.py', target_interface: 'run' });
  });

  expect(result).toEqual(['FUNCTION::FILE::core.py::run']);
});
