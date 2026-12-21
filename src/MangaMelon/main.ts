import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";

const API = "https://api.mangamelon.com/api";
type Series = { id: string; title: string; cover?: string; desc?: string; status?: string; authors?: string; genres?: string[] };
type Episode = { id: string; title: string; seq?: number; updated?: string; pages?: { url: string; seq?: number }[] };
function post<T>(c: PublicDataClient, path: string, input: Record<string, string | number | boolean>): Promise<T> {
  // The public form API serializes JSON as base64 in the data parameter.
  const encoded = Application.base64Encode(JSON.stringify(input));
  if (typeof encoded !== "string") throw new Error("Could not encode the form fields.");
  return c.json<T>(`${API}${path}`, queryString({ data: encoded }).slice(1) + "&sessionid=");
}
const card = (s: Series) => ({ ...s, synopsis: s.desc, author: s.authors });

export const MangaMelon = new PublicDataExtension({
  name: "MangaMelon",
  baseUrl: "https://mangamelon.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(c, page, order, search) {
    const limit = 36, skip = (page - 1) * limit;
    const r = await post<{ list: Series[]; total?: number }>(c, "/manga/list", {
      search, genre: "", lang: "en", sort: order === "popular" ? "popular" : "latest", includeNsfw: true, limit, skip,
    });
    return { items: r.list.map(card), next: r.total && r.total > 0 ? skip + r.list.length < r.total : r.list.length === limit };
  },
  async details(c, id) { return card((await post<{ manga: Series }>(c, "/manga/get", { target: id, withReviews: false })).manga); },
  async chapters(c, id) {
    const limit = 1000;
    const entries = await c.all(async (page) => {
      const { chapters } = await post<{ chapters: Episode[] }>(c, "/chapter/list", { target: id, status: 0, limit, skip: (page - 1) * limit });
      return { items: chapters, next: chapters.length === limit };
    }, (entry) => entry.id);
    return entries.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0)).map((entry) => ({ id: entry.id, title: entry.title, number: entry.seq,
      date: entry.updated?.startsWith("0001-") ? undefined : entry.updated,
    }));
  },
  async pages(c, id) {
    const { chapter } = await post<{ chapter: Episode }>(c, "/chapter/get", { target: id, all: true });
    return (chapter.pages ?? []).sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0)).map((page) => page.url);
  },
});
