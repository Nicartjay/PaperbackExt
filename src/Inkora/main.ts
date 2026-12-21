import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

const API = "https://api.spacely.tech/manhwa/index";
type Episode = { id: string; title?: string; chapterNumber?: number; releaseDate?: string; scanGroup?: { name: string }; versions?: Episode[] };
type Series = { id: string; title: string; image?: string; description?: string; genres?: string[]; type?: string; status?: string;
  authors?: string[]; artists?: string[]; altTitles?: string[]; chapters?: Episode[];
};
const details = (client: PublicDataClient, id: string) => client.cachedJson<Series>(`${API}/info/${segment(id)}`);

export const Inkora = new PublicDataExtension({
  name: "Inkora",
  baseUrl: "https://inkora.spacely.tech",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/title/${segment(id)}`,
  async list(client, page, order, q) {
    const path = order === "latest" ? `/latest?page=${page}`
      : `/advanced-search${queryString({ page, per_page: 24, q, sort: "follows", order: "desc" })}`;
    const result = await client.json<{ results: Series[]; hasNextPage: boolean }>(API + path);
    return { items: result.results.map((s) => ({ id: s.id, title: s.title, cover: s.image })), next: result.hasNextPage };
  },
  async details(client, id) {
    const s = await details(client, id);
    return { ...s, cover: s.image, synopsis: s.description, genres: [...(s.genres ?? []).map((g) => g.replace(/_/g, " ")), s.type],
      author: s.authors?.join(", "), artist: s.artists?.join(", "),
    };
  },
  async chapters(client, id) {
    const { chapters } = await details(client, id);
    return (chapters ?? []).flatMap((chapter) => [chapter, ...(chapter.versions ?? [])]).map((entry) => ({
      id: entry.id, title: entry.title, number: entry.chapterNumber, date: entry.releaseDate, group: entry.scanGroup?.name,
    }));
  },
  async pages(client, id) {
    const { pages } = await client.json<{ pages: { page: number; img: string }[] }>(`${API}/read/${segment(id)}`);
    return pages.sort((a, b) => a.page - b.page).map(({ img }) => img);
  },
});
