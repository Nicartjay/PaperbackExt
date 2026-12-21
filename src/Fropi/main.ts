import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Series = { slug: string; title: string; cover?: { url: string }; altTitles?: string[]; type?: string; status?: string;
  genres?: string[]; description?: string; authors?: string[]; artists?: string[]; tags?: string[] };
type Episode = { id: string; number: number; title?: string; translator?: string; access?: { locked?: boolean }; publishedAt?: string };
type Paged<T> = { items: T[]; nextCursor?: string };
const api = (c: PublicDataClient) => c.baseUrl.replace(/^https?:\/\/(?:www\.)?/i, "https://api.").replace(/\/$/, "") + "/v1";
const card = (s: Series) => ({ id: s.slug, title: s.title, cover: s.cover?.url, status: s.status, synopsis: s.description,
  altTitles: s.altTitles, genres: [...(s.genres ?? []), ...(s.tags ?? []), s.type],
  author: s.authors?.join(", "), artist: s.artists?.join(", "),
});

export const Fropi = new PublicDataExtension({
  name: "Fropi",
  baseUrl: "https://fropi.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/series/${segment(id)}`,
  async list(c, _page, order, q, cursor) {
    const base = api(c);
    if (order === "latest") {
      const result = await c.json<Paged<{ series: Series }>>(`${base}/updates${queryString({ limit: 50, cursor })}`);
      return { items: result.items.map((entry) => card(entry.series)), nextCursor: result.nextCursor };
    }
    const result = await c.json<Paged<Series>>(`${base}/series${queryString({ limit: 50, q, sort: order === "popular" ? "popularity" : undefined, cursor })}`);
    return { items: result.items.map(card), nextCursor: result.nextCursor };
  },
  async details(c, id) { return card(await c.json<Series>(`${api(c)}/series/${segment(id)}`)); },
  async chapters(c, id) {
    let cursor: string | undefined;
    const seen = new Set<string>();
    const chapters: Episode[] = [];
    for (let page = 0; page < 100; page++) {
      const response: Paged<Episode> = await c.json(`${api(c)}/series/${segment(id)}/chapters${queryString({ limit: 50, cursor })}`);
      chapters.push(...response.items);
      cursor = response.nextCursor;
      if (!cursor || seen.has(cursor) || !response.items.length) break;
      seen.add(cursor);
    }
    return chapters.map((ch) => ({ id: ch.id, title: ch.title, number: ch.number, date: ch.publishedAt, group: ch.translator, locked: ch.access?.locked }));
  },
  async pages(c, chapter, series) {
    const r = await c.json<{ access?: { locked?: boolean }; pages: { url: string }[] }>(`${api(c)}/series/${segment(series)}/chapters/${segment(chapter)}`);
    if (r.access?.locked) throw new Error("This chapter requires access on the source website.");
    return (r.pages ?? []).map((page) => page.url);
  },
});
