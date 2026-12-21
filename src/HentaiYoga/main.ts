import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const HentaiYoga = new PublicHtmlExtension({
  name: "Hentai.yoga",
  baseUrl: "https://hentai.yoga",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, title) => `/manga?page=${page}${title ? `&s=${encodeURIComponent(title)}` : ""}`,
    card: "section.gallery-grid-section article.mcard",
    link: "a.mcard-title-link",
    next: "a[rel=next]",
  },
  details: {
    title: ".manga-title-section h1",
    cover: ".manga-thumbnail-large img",
    synopsis: ".manga-description",
    genres: "dl.manhwa-info dd.manhwa-genres a",
  },
  chapters: {
    link: "ul.manga-chapters-list a.manga-chapter-list-link",
    title: ".manga-chapter-list-title",
    date: ".manga-chapter-list-meta",
  },
  pages: [["img.chapter-image", "src"]],
});
