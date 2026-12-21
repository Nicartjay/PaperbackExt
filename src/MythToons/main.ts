import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle, queryString, segment } from "../utils/public-data/template";

type Manga = { id: string; title: string; contentKind?: string; cover?: string; author?: string; artist?: string; description?: string;
  status?: string; alternativeTitle?: string; genres?: string[]; chapters?: { id: string; number: number; title: string; addedAt?: string; isLocked?: boolean }[];
};
const card = (s: Manga) => ({ id: s.id, title: s.title, cover: s.cover, author: s.author, artist: s.artist, status: s.status,
  synopsis: s.description, genres: s.genres, altTitles: s.alternativeTitle ? [s.alternativeTitle] : [],
});
const details = async (client: PublicDataClient, id: string) => (await client.next<{ dataDetails: Manga }>(`/manga/${segment(id)}`,
  (obj) => typeof (obj.dataDetails as Manga | undefined)?.title === "string")).dataDetails;

export const MythToons = new PublicDataExtension({
  name: "Myth Toons",
  baseUrl: "https://mythtoons.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(c, page, order, query) {
    if (order === "latest") {
      const rows = await c.json<Manga[]>(`/api/manga-list${queryString({ limit: 51, offset: (page - 1) * 50 })}`);
      return { items: rows.slice(0, 50).filter((entry) => entry.contentKind !== "novel").map(card), next: rows.length > 50 };
    }
    const rows = await c.cachedJson<Manga[]>("/api/manga-list", 180);
    return { items: rows.filter((entry) => entry.contentKind !== "novel" && containsTitle(query, entry.title)).map(card) };
  },
  async details(c, id) { return card(await details(c, id)); },
  async chapters(c, id) {
    const { chapters } = await details(c, id);
    return [...(chapters ?? [])].reverse().map((ch) => ({ id: ch.id, title: ch.title, number: ch.number, date: ch.addedAt, locked: ch.isLocked }));
  },
  async pages(c, id) {
    const type = await c.next<{ dataRead: { pages?: string[]; isLocked?: boolean } }>(`/read/${segment(id)}`, (obj) => !!obj.dataRead);
    if (type.dataRead.isLocked) throw new Error("This chapter requires access on Myth Toons.");
    return type.dataRead.pages ?? [];
  },
});
