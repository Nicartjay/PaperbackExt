import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const Manhwa210 = new PublicHtmlExtension({
  name: "Manhwa210",
  baseUrl: "https://manhwa210.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => `/search?sort=${order === "latest" ? "-updated_at" : "-views"}&page=${page}${title ? `&filter%5Bname%5D=${encodeURIComponent(title)}` : ""}`,
    card: "div.manga-vertical",
    link: "div.p-2 a",
    cover: ".cover",
    next: (page) => `a.page-link[href*='page=${page + 1}']`,
    latest: true,
  },
  details: {
    title: "span.grow.text-lg",
    cover: ".cover-frame .cover",
    synopsis: "div.py-4:has(> p.text-lg:contains(Plot)) > p:not(.text-lg)",
    genres: "div.mt-2:has(> span.text-gray-500:contains(Genres)) a",
    status: "div.mt-2:has(> span.text-gray-500:contains(Status)) a",
  },
  chapters: { link: "ul.overflow-y-auto > a[href*='/manga/']", title: "span.text-ellipsis", date: "span.timeago" },
  pages: [["div.text-center > img.lazy", "src"]],
});
