// Pure-TS stored-DEFLATE gzip + CRC32 + base64url encoder with no runtime/zlib dependencies.

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let bit = 0; bit < 8; bit++) {
    c = (c & 1) !== 0 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

const B64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function utf8Bytes(input: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code <= 0x7f) {
      out.push(code);
    } else if (code <= 0x7ff) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code <= 0xffff) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(out);
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU32LE(dst: Uint8Array, offset: number, value: number): void {
  dst[offset] = value & 0xff;
  dst[offset + 1] = (value >>> 8) & 0xff;
  dst[offset + 2] = (value >>> 16) & 0xff;
  dst[offset + 3] = (value >>> 24) & 0xff;
}

function gzipStored(input: Uint8Array): Uint8Array {
  const maxBlock = 0xffff;
  const blockCount = Math.max(1, Math.ceil(input.length / maxBlock));
  const out = new Uint8Array(10 + input.length + blockCount * 5 + 8);

  // RFC 1952 gzip header (DEFLATE, no flags, mtime 0, unknown OS)
  out[0] = 0x1f;
  out[1] = 0x8b;
  out[2] = 0x08;
  out[9] = 0xff;

  let src = 0;
  let dst = 10;
  for (let b = 0; b < blockCount; b++) {
    const len = Math.min(maxBlock, input.length - src);
    const nlen = ~len & 0xffff;
    const isFinal = b === blockCount - 1 ? 0x01 : 0x00;
    out[dst++] = isFinal;
    out[dst++] = len & 0xff;
    out[dst++] = (len >>> 8) & 0xff;
    out[dst++] = nlen & 0xff;
    out[dst++] = (nlen >>> 8) & 0xff;
    out.set(input.subarray(src, src + len), dst);
    src += len;
    dst += len;
  }

  writeU32LE(out, dst, crc32(input));
  writeU32LE(out, dst + 4, input.length >>> 0);
  return out;
}

function base64UrlNoPad(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64URL[(triple >>> 18) & 0x3f];
    out += B64URL[(triple >>> 12) & 0x3f];
    if (i + 1 < bytes.length) out += B64URL[(triple >>> 6) & 0x3f];
    if (i + 2 < bytes.length) out += B64URL[triple & 0x3f];
  }
  return out;
}

export function gzipBase64Url(input: string): string {
  return base64UrlNoPad(gzipStored(utf8Bytes(input)));
}
