import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Series = { slug: string; title: string; coverImage?: string; alternativeName?: string; author?: string; artist?: string;
  genres?: string[]; status?: string; description?: string;
  chapters: { slug: string; title: string; chapterNumber?: string; createdAt?: string }[];
};
const details = async (client: PublicDataClient, id: string) => (await client.next<{ manga: Series }>(
  `/manga/${segment(id)}`, (obj) => Array.isArray((obj.manga as Series | undefined)?.chapters), true,
)).manga;
const card = (series: Series) => ({ id: series.slug, title: series.title, cover: series.coverImage });

export const Asuratoons = new PublicDataExtension({
  name: "Asuratoons (unoriginal)",
  baseUrl: "https://www.asuratoons.info",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(client, page, order, q) {
    const path = q ? `/search${queryString({ q, page })}` : `/browse${queryString({ page, sort: order === "latest" ? "latest" : "popular" })}`;
    const r = await client.next<{ manga: Series[]; totalPages: number }>(path, (obj) => Array.isArray(obj.manga) && "totalPages" in obj, true);
    return { items: r.manga.map(card), next: page < r.totalPages };
  },
  async details(client, id) {
    const s = await details(client, id);
    return { ...card(s), author: s.author, artist: s.artist, genres: s.genres, status: s.status,
      synopsis: s.description, altTitles: s.alternativeName?.split(/,\s*/),
    };
  },
  async chapters(client, id) {
    const { chapters } = await details(client, id);
    return chapters.map((ch) => ({ id: ch.slug, title: ch.title, number: ch.chapterNumber, date: ch.createdAt }));
  },
  async pages(client, id) {
    const r = await client.next<{ chapter: { images: string[] } }>(`/chapter/${segment(id)}`,
      (obj) => Array.isArray((obj.chapter as { images?: unknown } | undefined)?.images), true);
    return r.chapter.images;
  },
});
