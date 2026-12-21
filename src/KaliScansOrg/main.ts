import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const KaliScansOrg = new PublicHtmlExtension({
  name: "KaliScans.org (unoriginal)",
  baseUrl: "https://kaliscans.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search?q=${encodeURIComponent(title)}&status=all&page=${page}`
      : `/${order === "latest" ? "latest" : "popular"}?page=${page}`,
    card: "div.book-item", link: "h3 a[href]", cover: ".thumb img", next: ".paginator a.active ~ a.btn", latest: true,
  },
  details: {
    title: ".book-info .name h1", cover: ".book-info #cover img", synopsis: ".summary .content",
    author: ".book-info .meta p:has(strong:contains(Authors)) span",
    genres: ".book-info .meta p:has(strong:contains(Genres)) a",
    status: ".book-info .meta p:has(strong:contains(Status)) span",
  },
  chapters: { link: "#chapter-list li a", title: ".chapter-title", date: ".chapter-update" },
  pages: [["#chapter-images img", "src"]],
});
