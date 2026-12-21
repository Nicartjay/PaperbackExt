import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Title = { id: string; title: string; coverNormal?: string; author?: string; artist?: string; status?: string; description?: string;
  alternativeNames?: string[]; type?: string; tags?: string[]; keywords?: string[];
  chapters: { title: string; number: string; sources: { id: string; sourceName: string; datetime?: string }[] }[];
};
const card = (t: Title) => ({ id: t.id, title: t.title, cover: t.coverNormal, author: t.author, artist: t.artist,
  status: t.status, synopsis: t.description, altTitles: t.alternativeNames, genres: [...(t.tags ?? []), ...(t.keywords ?? []), t.type],
});
const details = (client: PublicDataClient, id: string) => client.next<Title>(`/title-detail/${segment(id)}?_rsc`,
  (obj) => typeof obj.title === "string" && Array.isArray(obj.chapters), true);

export const Baetoon = new PublicDataExtension({
  name: "Baetoon",
  baseUrl: "https://baetoon.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/title-detail/${segment(id)}`,
  async list(client, page, order, text) {
    const query = queryString({ page, limit: 24, sort: order === "latest" ? "lastest-updates" : "most-view", text });
    const r = await client.json<{ data: Title[]; pagination: { totalPages: number } }>(`/api/titles/search${query}`);
    return { items: r.data.map(card), next: page < r.pagination.totalPages };
  },
  async details(client, id) { return card(await details(client, id)); },
  async chapters(client, id) {
    const { chapters } = await details(client, id);
    return chapters.flatMap((ch) => [...new Map(ch.sources.map((entry) => [entry.sourceName, entry])).values()].map((entry) => ({
      id: entry.id, title: ch.title, number: ch.number, date: entry.datetime, group: entry.sourceName,
    })));
  },
  async pages(client, id) {
    const r = await client.next<{ pages: string[] }>(`/chapter-detail/${segment(id)}?_rsc`,
      (obj) => "seriesId" in obj && Array.isArray(obj.pages), true);
    return r.pages;
  },
});
