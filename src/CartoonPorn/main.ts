import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const CartoonPorn = new PublicHtmlExtension({
  name: "CartoonPorn",
  baseUrl: "https://cartoonporn.to",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, title) => {
      const suffix = page > 1 ? `page/${page}/` : "";
      return title ? `/${suffix}?s=${encodeURIComponent(title)}&post_type=wp-manga`
        : `/porncomic/${suffix}?m_orderby=views&m_order=desc`;
    },
    card: "div.item_content, div.item-thumb, div.c-tabs-item__content",
    link: "a[href*='/porncomic/']",
    next: (page) => `a[href*='/page/${page + 1}/']`,
    include: (path) => /^\/porncomic\/[^/]+\/?$/.test(path),
  },
  details: {
    title: "h1.comic-hero__title",
    cover: ".comic-hero__image-wrap img",
    artist: ".meta-tag--artist",
    genres: ".meta-tag--genre",
  },
  chapters: {
    link: "a[href*='/porncomic/']",
    include: (path, series) => {
      const prefix = series.replace(/\/+$/, "") + "/";
      return path.startsWith(prefix) && /^[^/]+\/?$/.test(path.slice(prefix.length));
    },
  },
  pages: [["img.manga-img", "src"]],
  pageIncludes: "/WP-manga/data/",
});
