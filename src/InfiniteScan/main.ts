import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle, segment } from "../utils/public-data/template";
import { sameSitePath } from "../utils/public-html/template";

let cache: { base: string; slugs: string[]; origin: string; expires: number } | undefined;
const counts = async (c: PublicDataClient, id: string) => (await c.cachedJson<Record<string, Record<string, number>>>(`/json/${segment(id)}.json`, 300))[id];
const series = (id: string) => ({ id, title: id.replace(/(^|-)([a-z])/g, (_, dash, letter) => `${dash ? " " : ""}${letter.toUpperCase()}`), cover: `/gallery/${segment(id)}.webp` });
async function getSite(c: PublicDataClient) {
  if (cache?.base === c.baseUrl && cache.expires > Date.now()) return cache;
  const $ = await c.html("/");
  const script = sameSitePath($("script[type=module][src]").first().attr("src"), c.baseUrl);
  if (!script) throw new Error("Site catalog script not found.");
  const { body } = await c.request(script, "text/javascript");
  const origin = /https:\/\/pub-[0-9a-f]+\.r2\.dev/.exec(body)?.[0];
  if (!origin) throw new Error("Site did not specify an image host.");
  const candidates = [...new Set([...body.matchAll(/\/gallery\/([a-z0-9]+(?:-[a-z0-9]+)*)\.webp/g)]
    .map((result) => result[1]).filter((id) => !id.endsWith("-thumb-small")))];
  const slugs: string[] = [];
  for (let i = 0; i < candidates.length; i += 3) {
    const valid = await Promise.all(candidates.slice(i, i + 3).map(async (id) => {
      try { return await counts(c, id) ? id : undefined; }
      catch (error) { if (error instanceof Error && error.message.includes("HTTP 404")) return undefined; throw error; }
    }));
    slugs.push(...valid.filter((id): id is string => !!id));
  }
  cache = { base: c.baseUrl, origin, slugs, expires: Date.now() + 5 * 60_000 };
  return cache;
}

export const InfiniteScan = new PublicDataExtension({
  name: "Infinite-Scan",
  baseUrl: "https://www.infinite-scan.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => `/#/${segment(id)}`,
  async list(c, _page, _order, q) { return { items: (await getSite(c)).slugs.map(series).filter((s) => containsTitle(q, s.title)) }; },
  details: (_c, id) => series(id),
  async chapters(c, id) {
    const data = await counts(c, id);
    return Object.keys(data ?? {}).filter((name) => /^chapter_\d+$/.test(name)).map((name) => ({ id: name, number: Number(name.slice(8)) }))
      .sort((a, b) => b.number - a.number);
  },
  async pages(c, id, slug) {
    const count = (await counts(c, slug))?.[id] ?? 0;
    const { origin } = await getSite(c);
    if (!/^chapter_\d+$/.test(id) || !Number.isInteger(count) || count > 1000) return [];
    const folder = id.replace(/^c/, "C");
    return Array.from({ length: count }, (_, i) => `${origin}/book/${segment(slug)}/${folder}/${String(i + 1).padStart(2, "0")}.webp`);
  },
});
