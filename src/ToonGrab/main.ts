import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString, segment } from "../utils/public-data/template";

type Series = { slug: string; title: string; coverUrl: string; description?: string; author?: string; artist?: string; genres?: string[]; type?: string; status?: string };
type Episode = { chapterNumber: number; title?: string; createdAt?: string };
const map = (s: Series, id = s.slug) => ({ id, title: s.title, cover: s.coverUrl, author: s.author, artist: s.artist,
  synopsis: s.description, status: s.status, genres: [...(s.genres ?? []), s.type],
});

export const ToonGrab = new PublicDataExtension({
  name: "ToonGrab",
  baseUrl: "https://toongrab.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(client, page, order, search) {
    const query = queryString({ page, search, sort: order === "popular" ? "Most Popular" : undefined });
    const result = await client.json<{ data: Series[]; totalPages: number }>(`/api/manga/browse${query}`);
    return { items: result.data.map((s) => map(s)), next: page < result.totalPages };
  },
  async details(client, id) { return map(await client.json<Series>(`/api/manga/${segment(id)}`), id); },
  async chapters(client, id) {
    const chapters = await client.all(async (page) => {
      const result = await client.json<{ chapters: Episode[]; totalPages: number }>(`/api/manga/${segment(id)}/chapters?limit=100&page=${page}`);
      return { items: result.chapters, next: page < result.totalPages };
    }, (entry) => String(entry.chapterNumber));
    return chapters.map(({ chapterNumber, title, createdAt }) => ({ id: String(chapterNumber), number: chapterNumber,
      title: title ? `Chapter ${chapterNumber} - ${title}` : undefined, date: createdAt,
    }));
  },
  async pages(client, id, slug) {
    return (await client.json<{ images: string[] }>(`/api/manga/${segment(slug)}/chapter/${segment(id)}`)).images;
  },
});
