import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('active 2D bootstrap has no legacy SSVG model or editor dependency',()=>{
  const bootstrap=readFileSync('static/bootstrap.js','utf8');
  const surface=readFileSync('static/surfaces/cw2d.js','utf8');
  const editor=readFileSync('static/cw/editor2d.js','utf8');
  const layout=readFileSync('static/websvg/layout/tree.js','utf8');
  const projections=readFileSync('static/websvg/layout/projections.js','utf8');
  const canonicalLinks=readFileSync('static/cw/link_authoring.js','utf8');
  const joined=[bootstrap,surface,editor,layout,projections,canonicalLinks].join('\n');
  assert.doesNotMatch(joined,/\/ssvg\//i);
  assert.doesNotMatch(joined,/Ssvg(Model|Editor|Surface|State)/);
  assert.match(bootstrap,/activate\('cw2d'\)/);
  assert.match(editor,/\/api\/cw\/model\/replace/);
  assert.match(editor,/\/api\/cw\/export/);
  assert.doesNotMatch(editor,/document\.links/);
  assert.doesNotMatch(editor,/addItem\(/);
});

test('canonical Structure server has no legacy SSVG state endpoints',()=>{
  const server=readFileSync('app.py','utf8');
  assert.doesNotMatch(server,/ssvg_state|\/api\/ssvg\/state|SSVG_STATE/);
  assert.match(server,/\/api\/cw\/model\/replace/);
});
