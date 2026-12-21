import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const HentaiDad = new PublicHtmlExtension({
  name: "HentaiDad",
  baseUrl: "https://hentaidad.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => {
      const tail = page > 1 ? `/${page}` : "";
      return title ? `/search${tail}?q=${encodeURIComponent(title)}` : `/${order === "popular" ? "trending" : "images"}${tail}`;
    },
    card: "article.archive-card:has(.archive-card-type:contains(Gallery)) a.archive-card-link",
    link: "a", title: ".archive-card-title", next: "a.pagination-direction[rel=next]", latest: true,
  },
  details: {
    title: "header.post-header h1", cover: "#premium-gallery a.post-gallery-item img",
    genres: ".post-tags a", synopsis: ".post-description > div",
  },
  // The site's public markup has these links only for accessible galleries.
  verifySingleChapter: true,
  pages: [["#premium-gallery a.post-gallery-item", "href"]],
});
