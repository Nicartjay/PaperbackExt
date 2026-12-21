import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Episode = { id: string; chapter_number: number; created_at?: string };
type Series = { id: string; title: string; cover_image?: string; status?: string; type?: string; genres?: { name: string }[];
  synopsis?: string; alternative_titles?: string; author?: string; artist?: string; chapters?: Episode[];
};
const details = async (client: PublicDataClient, id: string) => (await client.cachedJson<{ data: Series }>(`/api/comics/${segment(id)}`)).data;
const info = (entry: Series) => ({ id: entry.id, title: entry.title, cover: entry.cover_image, status: entry.status,
  genres: [...(entry.genres ?? []).map((genre) => genre.name), entry.type], synopsis: entry.synopsis,
  altTitles: entry.alternative_titles?.split(" | "), author: entry.author, artist: entry.artist,
});

export const ManhwaH = new PublicDataExtension({
  name: "ManhwaH",
  baseUrl: "https://manhwah.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/title-detail/${segment(id)}`,
  async list(client, page, order, search) {
    const query = queryString({ page, limit: 24, sort: order === "popular" ? "popular" : "latest", search });
    const result = await client.json<{ data: Series[]; meta: { total_pages: number } }>(`/api/comics${query}`);
    return { items: result.data.map(info), next: page < result.meta.total_pages };
  },
  async details(client, id) { return info(await details(client, id)); },
  async chapters(client, id) {
    const { chapters } = await details(client, id);
    return (chapters ?? []).sort((a, b) => b.chapter_number - a.chapter_number).map((entry) => ({
      id: entry.id, number: entry.chapter_number, date: entry.created_at,
    }));
  },
  async pages(client, id) {
    const { data } = await client.json<{ data: { pages: { image_url: string; page_order: number }[] } }>(`/api/chapters/${segment(id)}`);
    return data.pages.sort((a, b) => a.page_order - b.page_order).map((entry) => entry.image_url);
  },
});
