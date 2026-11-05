// Minimal shared browser ZIP reader for canonical package transport.
// Reads the central directory, supports STORE (0) and DEFLATE (8), validates CRC32.
// Paths are package-relative and traversal is rejected.

import { ZipStore } from './zip_store.js';

const decoder = new TextDecoder('utf-8');

function u16(view, offset) {
  return view.getUint16(offset, true);
}

function u32(view, offset) {
  return view.getUint32(offset, true);
}

function safePath(name) {
  const normalized = String(name).replace(/\\/g, '/');
  if (!normalized || normalized.startsWith('/') || normalized.includes('\0')) {
    throw new Error(`invalid ZIP entry path: ${name}`);
  }
  const parts = normalized.split('/');
  if (parts.some(part => part === '..' || part === '')) {
    throw new Error(`unsafe ZIP entry path: ${name}`);
  }
  return normalized;
}

function findEndOfCentralDirectory(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const min = Math.max(0, bytes.length - 0xffff - 22);
  for (let offset = bytes.length - 22; offset >= min; offset -= 1) {
    if (u32(view, offset) === 0x06054b50) return offset;
  }
  throw new Error('ZIP end-of-central-directory not found');
}

async function inflateRaw(bytes) {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('DEFLATE ZIP import is not supported by this browser');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function decodeEntry(method, compressed) {
  if (method === 0) return compressed.slice();
  if (method === 8) return inflateRaw(compressed);
  throw new Error(`unsupported ZIP compression method: ${method}`);
}

export async function readZipEntries(input) {
  const buffer = input instanceof ArrayBuffer ? input : await input.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const eocd = findEndOfCentralDirectory(bytes);

  const disk = u16(view, eocd + 4);
  const centralDisk = u16(view, eocd + 6);
  if (disk !== 0 || centralDisk !== 0) throw new Error('multi-disk ZIP is not supported');

  const entryCount = u16(view, eocd + 10);
  const centralSize = u32(view, eocd + 12);
  const centralOffset = u32(view, eocd + 16);
  if (centralOffset + centralSize > bytes.length) throw new Error('ZIP central directory is out of bounds');

  const result = new Map();
  let offset = centralOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (u32(view, offset) !== 0x02014b50) throw new Error('invalid ZIP central directory entry');

    const flags = u16(view, offset + 8);
    const method = u16(view, offset + 10);
    const expectedCrc = u32(view, offset + 16);
    const compressedSize = u32(view, offset + 20);
    const uncompressedSize = u32(view, offset + 24);
    const nameLength = u16(view, offset + 28);
    const extraLength = u16(view, offset + 30);
    const commentLength = u16(view, offset + 32);
    const localOffset = u32(view, offset + 42);

    if ((flags & 0x0001) !== 0) throw new Error('encrypted ZIP entries are not supported');

    const name = safePath(decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLength)));
    if (result.has(name)) throw new Error(`duplicate ZIP entry: ${name}`);

    if (u32(view, localOffset) !== 0x04034b50) throw new Error(`invalid local ZIP header for ${name}`);
    const localNameLength = u16(view, localOffset + 26);
    const localExtraLength = u16(view, localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataOffset + compressedSize;
    if (dataEnd > bytes.length) throw new Error(`ZIP entry out of bounds: ${name}`);

    const data = await decodeEntry(method, bytes.slice(dataOffset, dataEnd));
    if (data.length !== uncompressedSize) throw new Error(`ZIP size mismatch: ${name}`);
    if (ZipStore.crc32(data) !== expectedCrc) throw new Error(`ZIP CRC mismatch: ${name}`);

    result.set(name, data);
    offset += 46 + nameLength + extraLength + commentLength;
  }

  return result;
}

export const ZipReader = Object.freeze({ readZipEntries });
