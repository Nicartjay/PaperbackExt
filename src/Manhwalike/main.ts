import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const Manhwalike = new PublicHtmlExtension({
  name: "Manhwalike",
  baseUrl: "https://manhwato.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  relativeIds: true,
  list: {
    path: (page, order, title) => title ? `/search?q=${encodeURIComponent(title)}&page=${page}`
      : `/${order === "latest" ? "" : "top-manga"}?page=${page}`,
    card: ".mt-updates article.mt-update",
    link: ".mt-update__title a",
    cover: ".mt-update__cover img",
    next: ".mt-pager a[rel=next]",
    latest: true,
  },
  details: {
    title: "h1.mt-dhero__title",
    cover: "figure.mt-dhero__cover img",
    synopsis: ".mt-synopsis .about",
    genres: "ul.mt-dhero__genres a",
    author: "p.mt-dhero__by",
    status: ".mt-dhero__tags .mt-kind--ongoing, .mt-dhero__tags .mt-kind--end",
  },
  chapters: { link: "ol.mt-clist li a", title: ".mt-clist__name", date: "time[datetime]" },
  pages: [[".mt-pages figure.mt-page img, .mt-pages .page-chapter img", "src"]],
});
