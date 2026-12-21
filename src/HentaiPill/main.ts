import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const HentaiPill = new PublicHtmlExtension({
  name: "HentaiPill",
  baseUrl: "https://hentaipill.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search?q=${encodeURIComponent(title)}&page=${page}`
      : `/${order === "latest" ? "language/english" : "popular"}${page > 1 ? `/${page}` : ""}`,
    card: "div.galleries-list > div.gallery-item", link: "a[href*='/gallery/']",
    title: "a[href*='/gallery/'] span", cover: "img.lazy", next: "ul.pagination a[rel=next]", latest: true,
  },
  details: {
    title: "div.reading-page-header h1", cover: "button.js-button-favorite", coverAttribute: "data-cover",
    artist: ".table-row:has(.table-label:contains(Artists)) .table-value a",
    genres: ".table-row:has(.table-label:contains(Tags)) .table-value a",
    field: (_, label) => label === "status" ? "Completed" : "",
  },
  pages: [["div.reading-pages-content img.lazy", "data-src"]],
});
