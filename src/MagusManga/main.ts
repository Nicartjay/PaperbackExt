import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

interface Series {
  id: number;
  slug: string;
  title: string;
  cover?: string;
  type?: string;
  status?: string;
  alternativeTitles?: string;
  description?: string;
  author?: string;
  artist?: string;
  genres?: { name: string }[];
}
interface Episode {
  id: number;
  slug: string;
  number: number;
  title?: string;
  createdAt?: string;
  requiresPurchase?: boolean;
}

const slugOf = (id: string) => id.split(/#|%23/i, 1)[0];
const api = (client: PublicDataClient) => client.baseUrl.replace(/^https?:\/\/(?:www\.)?/i, "https://api.").replace(/\/$/, "") + "/api";
const card = (series: Series) => ({ id: `${series.slug}#${series.id}`, title: series.title, cover: series.cover, status: series.status });

export const MagusManga = new PublicDataExtension({
  name: "Magus Manga",
  baseUrl: "https://magustoon.org",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  rateLimit: { numberOfRequests: 3, bufferInterval: 2 },
  sharePath: (id) => `/series/${segment(slugOf(id))}`,
  async list(client, page, order, q) {
    if (q && q.length < 2) return { items: [] };
    const path = q ? `/v1/series/search${queryString({ q, page, perPage: 100 })}`
      : `/v1/series${queryString({ page, sort: order === "latest" ? "latest" : "popular", order: "desc" })}`;
    const result = await client.json<{ data: Series[]; next?: number }>(api(client) + path);
    return { items: result.data.filter((series) => series.type !== "NOVEL").map(card), next: result.next != null };
  },
  async details(client, id) {
    const data = await client.json<Series>(`${api(client)}/v1/series/${segment(slugOf(id))}`);
    return { ...card(data), synopsis: load(data.description ?? "").root().text(), author: data.author, artist: data.artist,
      genres: [...(data.genres ?? []).map((genre) => genre.name), data.type], altTitles: data.alternativeTitles?.split(/\r?\n/),
    };
  },
  async chapters(client, id) {
    const series = slugOf(id);
    const episodes = await publicEpisodes(client, series);
    return episodes.map((entry) => ({
      id: `/series/${series}/${entry.slug}#${entry.id}`,
      title: entry.title ? `Chapter ${entry.number} - ${entry.title}` : undefined,
      number: entry.number, date: entry.createdAt, locked: entry.requiresPurchase,
    }));
  },
  async pages(client, chapterId, mangaId) {
    const series = slugOf(mangaId);
    const id = slugOf(chapterId).replace(/\/+$/, "").split("/").pop();
    if (!id) throw new Error("Invalid Magus Manga chapter ID.");
    const result = await client.json<{ images: { url: string; order: number }[]; requiresPurchase?: boolean }>(
      `${api(client)}/v1/series/${segment(series)}/chapters/${segment(id)}`,
    );
    if (result.requiresPurchase) throw new Error("This chapter requires access on Magus Manga.");
    const images = (result.images ?? []).sort((a, b) => a.order - b.order).map(({ url }) => ({
      url, number: Number(/^(?:page-)?(\d{1,6})(?=[._])/.exec(url.split("?")[0].split("/").pop() ?? "")?.[1]),
    }));
    if (images.every((page) => Number.isFinite(page.number))) images.sort((a, b) => a.number - b.number);
    return images.map(({ url }) => url);
  },
});

async function publicEpisodes(client: PublicDataClient, series: string): Promise<Episode[]> {
  const entries: Episode[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (let page = 0; page < 100; page++) {
    const path = `/v2/series/${segment(series)}/chapters${queryString({ limit: 100, cursor })}`;
    const result: { data: Episode[]; nextCursor?: string } = await client.json(api(client) + path);
    entries.push(...result.data);
    cursor = result.nextCursor;
    if (!cursor || seen.has(cursor) || !result.data.length) break;
    seen.add(cursor);
  }
  return entries;
}
