// Pure, deterministic Dean-Edwards p,a,c,k,e,d unpacker (no eval).
// Kept local to MangaHome so MangaHere stays untouched.

function encodeRadix(value: number, radix: number): string {
  const prefix = value < radix ? "" : encodeRadix(Math.floor(value / radix), radix);
  const rem = value % radix;
  const ch = rem > 35 ? String.fromCharCode(rem + 29) : rem.toString(36);
  return prefix + ch;
}

export function unpack(packed: string): string {
  const source = packed.replace(/^\s*eval\s*\(/, "(");
  const argsMatch =
    /\}\s*\(\s*'([\s\S]*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'([\s\S]*?)'\s*\.split\(\s*'\|'\s*\)/.exec(
      source,
    );
  if (!argsMatch) return packed;

  const payload = argsMatch[1]
    .replace(/\\\\/g, "\\")
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, "\n");
  const radix = Number.parseInt(argsMatch[2], 10);
  const count = Number.parseInt(argsMatch[3], 10);
  const keywords = argsMatch[4].split("|");

  if (!Number.isFinite(radix) || radix < 2 || radix > 62 || !Number.isFinite(count)) {
    return packed;
  }

  const dict = new Map<string, string>();
  for (let i = 0; i < count; i++) {
    const word = keywords[i];
    if (word) dict.set(encodeRadix(i, radix), word);
  }

  return payload.replace(/\b\w+\b/g, (token) => dict.get(token) ?? token);
}
