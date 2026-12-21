import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const ILikeComix = new PublicHtmlExtension({
  name: "ILikeComix",
  baseUrl: "https://ilikecomix.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, title) => {
      const suffix = page > 1 ? `page/${page}/` : "";
      return title ? `/${suffix}?s=${encodeURIComponent(title)}` : `/king-porn-comics/${suffix}`;
    },
    card: "article",
    link: "h2.post-title a",
    cover: "figure.post-image img",
    next: "a.nextp",
  },
  details: { title: "h1.post-title" },
  pages: [["figure[data-pswp-src], .entry-content img[data-pswp-src]", "data-pswp-src"], [".entry-content img", "src"]],
  pageIncludes: "/comic/",
});
