import test from 'node:test';
import assert from 'node:assert/strict';

import { createStoreZip } from '../../static/core/zip_store.js';
import { readZipEntries } from '../../static/core/zip_reader.js';
import { cwPackageEntries, cwPayloadEntries } from '../../static/core/cw_package.js';

const utf8 = value => new TextEncoder().encode(value);
const archiveBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

test('canonical CW archive transport preserves text and binary assets', async () => {
  const archive = createStoreZip([
    { name: 'Demo/Format/CW.json', data: utf8('{"format":"CW"}') },
    { name: 'Demo/Format/NodeTypes/FILE/index.cwn', data: utf8('#FILE') },
    { name: 'Demo/Model/model.cw', data: utf8('#MODEL') },
    { name: 'Demo/Assets/icon.bin', data: new Uint8Array([0, 1, 2, 253, 254, 255]) },
    { name: 'Demo/README.md', data: utf8('unrelated') },
  ]);
  const entries = await readZipEntries(archiveBuffer(archive));
  const selection = cwPackageEntries(entries);
  assert.equal(selection.name, 'Demo');
  assert.deepEqual(selection.selected.sort(), [
    'Demo/Assets/icon.bin',
    'Demo/Format/CW.json',
    'Demo/Format/NodeTypes/FILE/index.cwn',
    'Demo/Model/model.cw',
  ]);
  const payload = cwPayloadEntries(entries, selection);
  const byPath = new Map(payload.map(entry => [entry.path, entry]));
  assert.equal(byPath.get('Demo/Format/CW.json').content, '{"format":"CW"}');
  assert.equal(byPath.get('Demo/Model/model.cw').content, '#MODEL');
  assert.equal(byPath.get('Demo/Assets/icon.bin').content_base64, 'AAEC/f7/');
  assert.equal(byPath.has('Demo/README.md'), false);
});

test('CW archive selection rejects ambiguous or incomplete canonical roots', () => {
  const one = new Map([['Format/CW.json', utf8('{}')]]);
  assert.throws(() => cwPackageEntries(one), /Model\/model\.cw/);
  const two = new Map([
    ['First/Format/CW.json', utf8('{}')],
    ['Second/Format/CW.json', utf8('{}')],
    ['First/Model/model.cw', utf8('#MODEL')],
  ]);
  assert.throws(() => cwPackageEntries(two), /exactly one Format\/CW\.json/);
});

test('ZIP transport rejects paths that escape a canonical package', async () => {
  const archive = createStoreZip([{ name: '../outside', data: utf8('bad') }]);
  await assert.rejects(
    readZipEntries(archiveBuffer(archive)),
    /unsafe|invalid|path/i,
  );
});
