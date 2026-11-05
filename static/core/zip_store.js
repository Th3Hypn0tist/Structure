// Minimal browser-native ZIP writer using STORE (method 0).
// No dependency, no compression, deterministic structure.

const encoder = new TextEncoder();

let CRC_TABLE = null;

function crcTable() {
  if (CRC_TABLE) return CRC_TABLE;
  CRC_TABLE = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[n] = c >>> 0;
  }
  return CRC_TABLE;
}

function crc32(bytes) {
  const table = crcTable();
  let crc = 0xffffffff;
  for (const byte of bytes) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function bytes(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return encoder.encode(String(value));
}

function u16(value) {
  const out = new Uint8Array(2);
  new DataView(out.buffer).setUint16(0, value, true);
  return out;
}

function u32(value) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, true);
  return out;
}

function concat(parts) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function localHeader(nameBytes, dataBytes, crc) {
  return concat([
    u32(0x04034b50),
    u16(20),
    u16(0x0800),
    u16(0),
    u16(0),
    u16(0),
    u32(crc),
    u32(dataBytes.length),
    u32(dataBytes.length),
    u16(nameBytes.length),
    u16(0),
    nameBytes,
  ]);
}

function centralHeader(nameBytes, dataBytes, crc, localOffset) {
  return concat([
    u32(0x02014b50),
    u16(20),
    u16(20),
    u16(0x0800),
    u16(0),
    u16(0),
    u16(0),
    u32(crc),
    u32(dataBytes.length),
    u32(dataBytes.length),
    u16(nameBytes.length),
    u16(0),
    u16(0),
    u16(0),
    u16(0),
    u32(0),
    u32(localOffset),
    nameBytes,
  ]);
}

export function createStoreZip(entries) {
  const locals = [];
  const centrals = [];
  let localOffset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = bytes(entry.data);
    const crc = crc32(dataBytes);
    const local = localHeader(nameBytes, dataBytes, crc);
    const central = centralHeader(nameBytes, dataBytes, crc, localOffset);
    locals.push(local, dataBytes);
    centrals.push(central);
    localOffset += local.length + dataBytes.length;
  }

  const localBlock = concat(locals);
  const centralBlock = concat(centrals);
  const end = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(centralBlock.length),
    u32(localBlock.length),
    u16(0),
  ]);

  return concat([localBlock, centralBlock, end]);
}

export const ZipStore = Object.freeze({ createStoreZip, crc32 });
