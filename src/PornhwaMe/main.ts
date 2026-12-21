import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const PornhwaMe = new PublicHtmlExtension({
  name: "Pornhwa.me",
  baseUrl: "https://pornhwa.me",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search/${encodeURIComponent(title)}/`
      : `/${order === "latest" ? "latest-update" : "trending"}/${page > 1 ? `${page}/` : ""}`,
    card: "#komikbaru [itemtype$=ComicSeries]",
    link: "a[itemprop=url][title]",
    next: "link[rel=next]",
    latest: true,
  },
  details: { title: "article h1", cover: "[itemprop=image] img", genres: "article a[href^='/genre/']" },
  chapters: { link: "ul#chapter-list > li[data-ch] a", title: "span" },
  pages: [["img.chapter-img", "src"]],
});
