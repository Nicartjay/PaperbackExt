import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, queryString, containsTitle, segment } from "../utils/public-data/template";
import { pageImage } from "../utils/public-html/template";

const comic = { id: "/comic/", title: "Nortverse", author: "nortuet", artist: "nortuet", synopsis: "Tara and Beverly",
  cover: "/wp-content/uploads/2023/02/cropped-Site-Icon.png", status: "Ongoing" };
type Strip = { slug: string; title: { rendered: string }; date_gmt?: string };
const postType = "/wp-json/wp/v2/comic";

export const Nortverse = new PublicDataExtension({
  name: "Nortverse",
  baseUrl: "https://nortverse.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: () => "/comic/",
  list: (_client, _page, _order, q) => ({ items: containsTitle(q, comic.title, comic.author) ? [comic] : [] }),
  details: () => comic,
  async chapters(client) {
    const chapters = await client.all(async (page) => {
      const query = queryString({ order: "asc", per_page: 100, page, _fields: "slug,title,date_gmt" });
      const reply = await client.request(postType + query, "application/json");
      const items = JSON.parse(reply.body) as Strip[];
      const total = Number(reply.headers["x-wp-totalpages"] ?? reply.headers["X-WP-TotalPages"] ?? 1);
      return { items, next: page < total };
    }, (strip) => strip.slug);
    return chapters.map((strip, index) => ({ id: strip.slug, number: index + 1,
      title: load(strip.title.rendered).root().text(), date: strip.date_gmt ? `${strip.date_gmt}Z` : undefined,
    })).reverse();
  },
  async pages(client, id) {
    const [post] = await client.json<{ content: { rendered: string } }[]>(`${postType}?slug=${segment(id)}&_fields=content`);
    const $ = load(post?.content.rendered ?? "");
    return $("img").map((_, el) => pageImage($(el), client.baseUrl)).get();
  },
});
