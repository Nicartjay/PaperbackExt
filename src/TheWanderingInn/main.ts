import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, containsTitle, queryString } from "../utils/public-data/template";
import { pageImage } from "../utils/public-html/template";

const series = [
  { id: "/table-of-contents/", title: "The Wandering Inn", category: 1, taxonomy: "tags", termPath: "tag", status: "Ongoing",
    cover: "/wp-content/uploads/2024/12/TWIComicPoster2024_wLogo_Websize.png", author: "pirateaba", artist: "Dana ‘ArtsyNada’ Johns" },
  { id: "/category/mini-comics/", title: "The Wandering Inn Mini Comics", category: 37, taxonomy: "collection", termPath: "collection",
    cover: "/wp-content/uploads/2025/11/BOCxTWI_thumbs_01_ty421-1.jpg" },
];
function comic(id: string) {
  const match = series.find((s) => s.id === id);
  if (!match) throw new Error("Unknown webcomic.");
  return match;
}
type Term = { id: number; name: string; slug: string };
type Post = { id: number; date_gmt?: string; title: { rendered: string }; class_list?: string[] };
const decode = (html: string) => load(html).root().text().trim();
async function all<T extends { id: number }>(c: PublicDataClient, route: string, params: Record<string, string | number>) {
  return c.all(async (page) => {
    const result = await c.request(`/wp-json/wp/v2/${route}${queryString({ ...params, per_page: 100, page })}`, "application/json");
    const total = Number(result.headers["x-wp-totalpages"] ?? result.headers["X-WP-TotalPages"] ?? 1);
    return { items: JSON.parse(result.body) as T[], next: page < total };
  }, (entry) => String(entry.id));
}

export const TheWanderingInn = new PublicDataExtension({
  name: "The Wandering Inn",
  baseUrl: "https://webcomic.wanderinginn.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  list: (_c, _page, _order, q) => ({ items: series.filter((entry) => containsTitle(q, entry.title)) }),
  details: (_c, id) => comic(id),
  async chapters(c, id) {
    const target = comic(id);
    const [terms, posts] = await Promise.all([
      all<Term>(c, target.taxonomy, { _fields: "id,name,slug" }),
      all<Post>(c, "posts", { categories: target.category, _fields: "id,date_gmt,title,class_list" }),
    ]);
    const byName = new Map(terms.map((term) => [decode(term.name), term]));
    const result = new Map<number, { id: string; title: string; date: string; locked: boolean }>();
    for (const post of posts) {
      const name = decode(post.title.rendered).split(":", 1)[0].trim();
      const term = byName.get(name);
      if (!term) continue;
      const date = post.date_gmt ? `${post.date_gmt}Z` : "";
      const old = result.get(term.id);
      const locked = post.class_list?.includes("post-password-required") === true || old?.locked === true;
      result.set(term.id, { id: String(term.id), title: name, date: old?.date && old.date < date ? old.date : date, locked });
    }
    return [...result.values()].sort((a, b) => b.date.localeCompare(a.date)).map((entry, index, entries) => ({ ...entry, number: entries.length - index }));
  },
  async pages(c, id, manga) {
    if (!/^\d+$/.test(id)) return [];
    const target = comic(manga);
    const posts = await all<{ id: number; content: { rendered: string; protected?: boolean } }>(c, "posts", {
      [target.taxonomy]: id, categories: target.category, orderby: "date", order: "asc", _fields: "id,content",
    });
    const images = posts.map(({ content }) => {
      if (content.protected) return [];
      const $ = load(content.rendered);
      return $("img").map((_, node) => pageImage($(node), c.baseUrl)).get().filter(Boolean);
    });
    if (images.some((group) => !group.length)) throw new Error("This comic includes pages that aren't publicly available yet.");
    return images.flat();
  },
});
