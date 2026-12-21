import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Series = { urlSlug?: string; title: string; coverImage?: string; altTitle?: string; originalTitle?: string; aliases?: string[];
  description?: string; status?: string; type?: string; genres?: { name: string }[]; tags?: { name: string }[] };
type Episode = { number: number; title?: string; hasAccess?: boolean; publishedAt?: string };
const path = (id: string) => `/series/comic/${segment(id)}`;
const data = (c: PublicDataClient, id: string, page = 1) => c.next<{ series: Series; chapters: Episode[]; totalPages: number }>(
  path(id) + (page > 1 ? `?page=${page}` : ""), (obj) => Boolean(obj.series) && Array.isArray(obj.chapters) && "totalPages" in obj,
);

export const DesireScans = new PublicDataExtension({
  name: "DesireScans",
  baseUrl: "https://desirescans.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: path,
  async list(client, page, order, q) {
    const query = queryString({ page, limit: 24, contentMode: "comics", sort: order === "latest" ? "updated" : "popular", q });
    const r = await client.json<{ data: Series[]; meta: { hasMore: boolean } }>(`/api/series${query}`);
    return { items: r.data.flatMap((s) => s.urlSlug ? [{ id: s.urlSlug, title: s.title, cover: s.coverImage }] : []), next: r.meta.hasMore };
  },
  async details(client, id) {
    const { series: s } = await data(client, id);
    return { id, title: s.title, cover: s.coverImage, synopsis: s.description, status: s.status,
      genres: [...(s.genres ?? []).map((item) => item.name), ...(s.tags ?? []).map((item) => item.name), s.type],
      altTitles: [s.altTitle, s.originalTitle, ...(s.aliases ?? [])].filter((v): v is string => !!v),
    };
  },
  async chapters(client, id) {
    const chapters = await client.all(async (page) => {
      const r = await data(client, id, page);
      return { items: r.chapters, next: page < r.totalPages };
    }, (ch) => String(ch.number));
    return chapters.sort((a, b) => b.number - a.number).map((ch) => ({ id: String(ch.number), number: ch.number,
      title: ch.title, date: ch.publishedAt, locked: ch.hasAccess === false,
    }));
  },
  async pages(client, id, series) {
    const r = await client.next<{ pages: { imageUrl?: string; pageNumber: number; isRedacted?: boolean }[]; hasAccess?: boolean }>(
      `${path(series)}/chapter/${segment(id)}`, (obj) => Array.isArray(obj.pages) && "number" in obj,
    );
    if (r.hasAccess === false || r.pages.some((page) => page.isRedacted)) throw new Error("This chapter requires access on the source website.");
    return r.pages.sort((a, b) => a.pageNumber - b.pageNumber).flatMap((page) => page.imageUrl ? [page.imageUrl] : []);
  },
});
