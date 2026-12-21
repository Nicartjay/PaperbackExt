import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";


export const Mangastash = new PublicHtmlExtension({
  name: "Mangastash",
  baseUrl: "https://mangastash.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search?q=${encodeURIComponent(title)}&page=${page}`
      : `/browse/?sort=${order === "latest" ? "latest" : "popular-month"}&page=${page}`,
    card: ".series-grid a.series-card, a.search-result-row", link: "a", title: "h3",
    next: ".pagination a.page-next", latest: true,
  },
  details: {
    title: ".series-meta h1", cover: ".series-cover img", synopsis: ".series-description",
    author: ".series-author", genres: ".series-tags a.tag-chip", status: ".series-badges .badge:not(.lang-badge)",
  },
  chapters: { link: "#chapter-list a.chapter-row", title: ".chapter-num, .chapter-title", reverse: true, numberFromTitle: true },
  pages: [["#reader-pages .reader-page img[data-src]", "data-src"]],
});
