import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

type Album = { albumID: number; addDt?: string; thumbnailUri: string; title: string; author?: string;
  tags?: string; albumType?: string; aiDescription?: string; images?: { imageUri: string; sort: number }[] };
const image = (uri: string) => "https://i.eahentai.com/file/ea-gallery/" + uri.split("/").map(segment).join("/");
const details = async (c: PublicDataClient, id: string) => (await c.cachedJson<Album[]>(`/api/image/album/${segment(id)}`))[0];
const summary = (a: Album) => ({ id: String(a.albumID), title: a.title, cover: a.thumbnailUri ? image(a.thumbnailUri) : undefined });

export const EAHentai = new PublicDataExtension({
  name: "EAHentai",
  baseUrl: "https://eahentai.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/a/${segment(id)}`,
  async list(c, page, order, q) {
    const common = { page: page - 1, take: 42 };
    if (order === "latest" || q) {
      const url = q ? `/api/image/search/v2/${queryString({ ...common, type: "gallery", q, orderby: "views_alltime" })}`
        : `/api/image/latest/${queryString(common)}`;
      const result = await c.json<{ items: Album[]; totalPages: number }>(url);
      return { items: result.items.map(summary), next: page < result.totalPages };
    }
    const result = await c.json<Album[]>(`/api/image/popular/${queryString({ ...common, orderby: "views_alltime" })}`);
    return { items: result.map(summary), next: result.length === 42 };
  },
  async details(c, id) {
    const a = await details(c, id);
    return { ...summary(a), synopsis: a.aiDescription, author: a.author?.split("|").join(", "), status: "Completed",
      genres: `${a.albumType ?? ""}|${a.tags ?? ""}`.split("|").filter(Boolean),
    };
  },
  async chapters(c, id) {
    const album = await details(c, id);
    return album.images?.length ? [{ id, number: 1, title: "Full comic", date: album.addDt }] : [];
  },
  async pages(c, id) {
    return [...((await details(c, id)).images ?? [])].sort((a, b) => a.sort - b.sort).map((entry) => image(entry.imageUri));
  },
});
