import { ContentRating } from "@paperback/types";
import { PublicDataExtension, containsTitle, segment } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

const comic = { id: "the-girl-from-random-chatting", title: "The Girl from Random Chatting", author: "Eun Hyuk Park",
  status: "Completed", genres: ["Action", "Drama", "Comedy", "Romance", "Slice of Life"] };
const selector = "figure.wp-block-gallery figure.wp-block-image:last-child noscript img";

export const TheGirlFromRandomChattingMangaOnline = new PublicDataExtension({
  name: "The Girl from Random Chatting Manga Online",
  baseUrl: "https://thegirlfromrandomchatting.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: () => "/",
  async list(client, _page, _order, q) {
    if (!containsTitle(q, comic.title)) return { items: [] };
    const $ = await client.html("/");
    return { items: [{ ...comic, cover: pageImage($(selector).first(), client.baseUrl) }] };
  },
  async details(client) {
    const $ = await client.html("/");
    return { ...comic, cover: pageImage($(selector).first(), client.baseUrl) };
  },
  async chapters(client) {
    const chapters = await client.json<{ title: string; date: string; url: string }[]>("/wp-json/mg/v1/chapters-list");
    return chapters.flatMap((entry) => {
      const id = sameSitePath(entry.url, client.baseUrl).match(/^\/manga\/([^/]+)/)?.[1];
      if (!id) return [];
      const title = entry.title.split(", ").pop();
      return [{ id, title, date: entry.date, number: /chapter\s+(\d+(?:\.\d+)?)/i.exec(title ?? "")?.[1] }];
    });
  },
  async pages(client, id) {
    const url = `/manga/${segment(id)}/`;
    const $ = await client.html(url);
    return $("p > noscript > img").map((_, item) => pageImage($(item), client.url(url))).get();
  },
});
