import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

const API = "https://api.oriyami.com/api/mangas";
type Series = { slug: string; title: string; type: string; cover_url?: string; status?: string; genres?: string[]; mangakas?: string[];
  alternative_names?: string[]; synopsis?: string; scans?: { number: string; kind: string; created_at?: string; published_at?: string }[] };
const sitePath = (s: Series) => `/${({ Manhwa: "manhwa", Manhua: "manhua", "Digital Comic": "digital-comic" } as Record<string, string>)[s.type] ?? "manga"}/${segment(s.slug)}`;
const card = (s: Series) => ({ id: s.slug, title: s.title, cover: s.cover_url, status: s.status, genres: [...(s.genres ?? []), s.type], sharePath: sitePath(s) });
const read = (c: PublicDataClient, id: string) => c.cachedJson<Series>(`${API}/${segment(id)}/`);

export const OriYami = new PublicDataExtension({
  name: "OriYami",
  baseUrl: "https://oriyami.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(c, page, order, q) {
    const route = order === "popular" ? "popular-list" : order === "latest" ? "recently-updated" : "browse";
    const r = await c.json<{ results: Series[]; next?: string }>(`${API}/${route}/${queryString({ page, page_size: 18, q })}`);
    return { items: r.results.map(card), next: Boolean(r.next) };
  },
  async details(c, id) {
    const data = await read(c, id);
    return { ...card(data), synopsis: data.synopsis, altTitles: data.alternative_names, author: data.mangakas?.join(", ") };
  },
  async chapters(c, id) {
    const { scans } = await read(c, id);
    return (scans ?? []).map((entry) => ({ id: `${entry.kind.toLowerCase()}-${entry.number}`, number: Number(entry.number),
      title: `${entry.kind} ${entry.number}`, date: entry.published_at ?? entry.created_at,
    }));
  },
  async pages(c, id, series) {
    const number = id.substring(id.indexOf("-") + 1);
    const r = await c.json<{ pages: { image_url: string }[] }>(`${API}/${segment(series)}/chapters/${segment(number)}/`);
    return r.pages.map((entry) => entry.image_url);
  },
});
