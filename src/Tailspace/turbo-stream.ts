// React Router single fetch (turbo-stream) `.data` payload decoder.
// Ported from keiyoushi's Tailspace `TurboStream.kt`.

export function parseRouteData<T>(body: string, route: string): T {
  const root = decodeTurboStream(body);
  if (root === null || typeof root !== "object") {
    throw new Error(`Invalid turbo-stream payload for route ${route}.`);
  }
  const entry = (root as Record<string, unknown>)[route];
  if (entry === null || typeof entry !== "object" || !("data" in entry)) {
    throw new Error(`Missing route data for ${route}.`);
  }
  return (entry as { data: T }).data;
}

export function decodeTurboStream(body: string): unknown {
  const lines = body.split(/\r?\n/);
  if (!lines.length || !lines[0].trim()) {
    throw new Error("Empty turbo-stream response.");
  }
  const rootPayload: unknown = JSON.parse(lines[0]);
  if (!Array.isArray(rootPayload)) {
    throw new Error("Invalid turbo-stream root array.");
  }
  const flat: unknown[] = rootPayload;

  // Deferred values sent after the first line, keyed by placeholder slot (`P<n>:<payload>`).
  const promises = new Map<number, number>();
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const head = line.slice(0, colonIdx);
    const payload: unknown = JSON.parse(line.slice(colonIdx + 1));
    let valueIndex: number;
    if (Array.isArray(payload)) {
      valueIndex = flat.length;
      for (const item of payload) flat.push(item);
    } else if (typeof payload === "number") {
      valueIndex = payload;
    } else {
      continue;
    }

    if (head.startsWith("P")) {
      const slot = Number.parseInt(head.slice(1), 10);
      if (Number.isFinite(slot)) promises.set(slot, valueIndex);
    }
  }

  const cache = new Map<number, unknown>();
  const resolving = new Set<number>();

  function resolve(index: number): unknown {
    // Negative indices represent null, undefined, NaN, and similar markers.
    if (index < 0 || index >= flat.length) return null;
    if (cache.has(index)) return cache.get(index);
    if (resolving.has(index)) return null;
    resolving.add(index);

    const el = flat[index];
    let result: unknown;
    if (el === null || typeof el !== "object") {
      result = el;
    } else if (Array.isArray(el)) {
      const first = el[0];
      if (first === "P" && typeof el[1] === "number") {
        const target = promises.get(el[1]);
        result = target !== undefined ? resolve(target) : null;
      } else if (first === "Z" && typeof el[1] === "number") {
        result = resolve(el[1]);
      } else if (first === "D") {
        // Date, as epoch millis.
        result = el[1] ?? null;
      } else {
        result = el.map((item) => (typeof item === "number" ? resolve(item) : item));
      }
    } else {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(el as Record<string, unknown>)) {
        const rawKey = k.startsWith("_") ? k.slice(1) : k;
        const keyIdx = Number.parseInt(rawKey, 10);
        const key =
          Number.isFinite(keyIdx) && keyIdx >= 0 && keyIdx < flat.length
            ? String(flat[keyIdx])
            : k;
        out[key] = typeof v === "number" ? resolve(v) : v;
      }
      result = out;
    }

    resolving.delete(index);
    cache.set(index, result);
    return result;
  }

  return resolve(0);
}
