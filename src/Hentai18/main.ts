import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const Hentai18 = new PublicHtmlExtension({
  name: "Hentai18",
  baseUrl: "https://hentai18.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search?s=${encodeURIComponent(title)}`
      : `/${order === "latest" ? "new-manga-hentai" : "top-hentai"}?page=${page}`,
    card: "#comics-grid article.hx-card",
    link: "h3.hx-card-title a",
    next: "a[rel=next]",
    latest: true,
  },
  details: {
    title: ".hx-detail-info h1",
    cover: ".hx-detail-poster img",
    author: "a.hx-pill-artist",
    status: ".hx-pill-status, .hx-pill-done",
    genres: ".hx-pills a[href^='/category/'], .hx-genres a.hx-genre",
    synopsis: ".hx-synopsis-text",
  },
  chapters: { link: "#chapter-list a.hx-ep", title: ".hx-ep-name", date: "time.hx-ep-date" },
  pages: [[".hx-pages img[data-page]", "src"]],
});
