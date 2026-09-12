import { test, expect } from '@playwright/test';

test('Function surfaces stay visible and touched Functions expose their data interface', async ({ page }) => {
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
        {
          label: 'on_select()',
          function_ref: 'FUNCTION::FILE::handlers.py::abc',
          input_refs: ['DATA_SELECTION'],
          output_refs: ['DATA_RESULT'],
        },
        { label: 'helper()', function_ref: 'FUNCTION::FILE::handlers.py::def' },
      ],
      event_surfaces: [
        { event_id: 'EVENT::FILE::handlers.py::on_select()', function_ref: 'FUNCTION::FILE::handlers.py::abc' },
      ],
    };
    const model = { nodes: [{ ...node, source_kind: 'code_file', canonical_ref: 'FILE::handlers.py' }] };

    FunctionTouchRuntime.clear();
    const idle = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces);
    const refs = CodeExecutionTouch.begin(model, { event_id: 'EVENT::FILE::handlers.py::on_select()' });
    const touched = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces, state.functionTouchRefs);
    CodeExecutionTouch.end(model, { event_id: 'EVENT::FILE::handlers.py::on_select()' });
    const idleAgain = ProjectionLanguage.functionFoldLayout(node, node.function_surfaces, state.functionTouchRefs);

    return {
      refs,
      idle: { expanded: idle.expanded, rows: idle.rows.map(row => row.surface.label), y: idle.center[1] },
      touched: {
        expanded: touched.expanded,
        rows: touched.rows.map(row => ({ label: row.surface.label, variable: row.variable })),
        touched: touched.touched_count,
        y: touched.center[1],
      },
      idleAgain: { expanded: idleAgain.expanded, rows: idleAgain.rows.map(row => row.surface.label) },
      nodeTop: node.position[1] + node.half_size[1],
    };
  });

  expect(result.refs).toEqual(['FUNCTION::FILE::handlers.py::abc']);
  expect(result.idle.expanded).toBe(true);
  expect(result.idle.rows).toEqual(['on_select()', 'helper()']);
  expect(result.touched.expanded).toBe(true);
  expect(result.touched.rows).toEqual([
    { label: 'on_select()', variable: false },
    { label: 'IN · selection', variable: true },
    { label: 'OUT · result', variable: true },
    { label: 'helper()', variable: false },
  ]);
  expect(result.touched.touched).toBe(1);
  expect(result.touched.y).toBeGreaterThan(result.nodeTop);
  expect(result.idleAgain.expanded).toBe(true);
  expect(result.idleAgain.rows).toEqual(['on_select()', 'helper()']);
  await expect(page.locator('#errorReportButton')).toHaveText('ERRORS 0');
});

test('Function touch stays active until the last overlapping execution touch ends', async ({ page }) => {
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