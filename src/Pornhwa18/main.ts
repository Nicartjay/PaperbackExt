import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Episode = { chapter: number; created_at?: string; images?: Record<string, { src: string }> };
type Series = { slug: string; title: string; synopsis?: string; poster?: string; status?: string; alter?: string; type?: string;
  chapters?: Episode[]; taxonomy_relation?: { taxonomy: { name: string; type: string } }[] };
type QData = { _objs: unknown[]; _entry: string };

// Qwik's public loader format stores base-36 references into a JSON table.
function loader<T>(data: QData): T {
  const cache = new Map<number, unknown>(), visiting = new Set<number>();
  function resolve(ref: unknown, depth = 0): unknown {
    if (typeof ref !== "string" || !/^[a-z0-9]+$/i.test(ref) || depth > 100) return null;
    const index = parseInt(ref, 36);
    if (cache.has(index)) return cache.get(index);
    if (visiting.has(index)) return null;
    visiting.add(index);
    const value = data._objs[index];
    const result = Array.isArray(value) ? value.map((entry) => resolve(entry, depth + 1))
      : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([label, entry]) => [label, resolve(entry, depth + 1)]))
        : value === "\u0001" ? null : typeof value === "string" && value.charCodeAt(0) < 32 ? value.slice(1) : value;
    visiting.delete(index);
    cache.set(index, result);
    return result;
  }
  const root = resolve(data._entry) as { loaders?: Record<string, unknown> } | null;
  const payload = Object.values(root?.loaders ?? {}).find((value) => value != null);
  if (!payload) throw new Error("The source didn't return public reader data.");
  return payload as T;
}
const seriesPath = (id: string) => `/comic/${segment(id)}/`;
const card = (series: Series) => ({ id: series.slug, title: series.title, cover: series.poster?.replace("/188.165.221.196/", "/manhwa18.com/"),
  synopsis: series.synopsis, status: series.status === "on-hold" ? "Hiatus" : series.status,
  altTitles: series.alter?.split(/[,;]/), genres: [series.type, ...(series.taxonomy_relation ?? []).filter((entry) => entry.taxonomy.type === "genre").map((entry) => entry.taxonomy.name)],
  author: series.taxonomy_relation?.filter((entry) => entry.taxonomy.type === "author").map((entry) => entry.taxonomy.name).join(", "),
  artist: series.taxonomy_relation?.filter((entry) => entry.taxonomy.type === "artist").map((entry) => entry.taxonomy.name).join(", "),
});
const details = async (c: PublicDataClient, id: string) => loader<Series>(await c.cachedJson<QData>(`${seriesPath(id)}q-data.json`));

export const Pornhwa18 = new PublicDataExtension({
  name: "Pornhwa18",
  baseUrl: "https://pornhwa18.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: seriesPath,
  async list(c, page, order, q) {
    const path = q ? `/search/${segment(q)}` : order === "latest" ? "" : "/popular";
    const result = loader<Series[]>(await c.json<QData>(`${path}/q-data.json${queryString({ page: page > 1 ? page : undefined })}`));
    return { items: result.slice((page - 1) * 18).filter((series) => series.slug).map(card), next: result.length >= page * 18 };
  },
  async details(c, id) { return card(await details(c, id)); },
  async chapters(c, id) {
    const { chapters } = await details(c, id);
    return (chapters ?? []).map((episode) => ({ id: String(episode.chapter), number: episode.chapter, date: episode.created_at }));
  },
  async pages(c, id, series) {
    const { data } = loader<{ data: Series }>(await c.json<QData>(`${seriesPath(series)}chapter-${segment(id)}/q-data.json`));
    return Object.entries(data.chapters?.[0]?.images ?? {}).sort(([a], [b]) => Number(a) - Number(b)).map(([, page]) => page.src);
  },
});
