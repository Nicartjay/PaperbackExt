import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, queryString, containsTitle } from "../utils/public-data/template";

type Comic = { name: string; smallImage?: string | string[]; comicDescribe?: string };
type Episode = { name: string; chapter: number; detailsName: string; publishTime?: number; detailsContent?: string[] };
type Rows<T> = { data: { rows: T[] } };
const list = async (client: PublicDataClient) => (await client.cachedJson<Rows<Comic>>("/api/resource/comic/list", 300)).data.rows;
const episodes = async (c: PublicDataClient, name: string, chapter?: string) => (await c.json<Rows<Episode>>(
  `/api/resource/comic/details${queryString({ name, index: 1, size: 9999, chapter })}`,
)).data.rows;
const card = (entry: Comic) => ({ id: entry.name, title: entry.name,
  cover: Array.isArray(entry.smallImage) ? entry.smallImage[0] : entry.smallImage,
  synopsis: load(entry.comicDescribe ?? "").root().text().trim(),
});
function nameOf(id: string) { try { return decodeURIComponent(id); } catch { return id; } }

export const ArknightsComics = new PublicDataExtension({
  name: "Arknights Comics",
  baseUrl: "https://arknights.global",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => `/comic${queryString({ name: nameOf(id) })}`,
  async list(c, _page, _order, q) { return { items: (await list(c)).filter((comic) => containsTitle(q, comic.name)).map(card) }; },
  async details(c, id) {
    const comic = (await list(c)).find((entry) => entry.name === nameOf(id));
    if (!comic) throw new Error("Comic not found in the Arknights directory.");
    return card(comic);
  },
  async chapters(c, id) {
    return (await episodes(c, nameOf(id))).sort((a, b) => b.chapter - a.chapter).map((entry) => ({
      id: String(entry.chapter), number: entry.chapter, title: entry.detailsName, date: entry.publishTime,
    }));
  },
  async pages(c, id, series) {
    return (await episodes(c, nameOf(series), id)).filter((entry) => String(entry.chapter) === id).flatMap((entry) => entry.detailsContent ?? []);
  },
});
