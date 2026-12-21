import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";
import { queryString } from "../utils/public-data/template";


export const MangaCherri = new PublicHtmlExtension({
  name: "MangaCherri",
  baseUrl: "https://mangacherri.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, q) => `/manga${queryString({ page, q, sort: order === "popular" ? "popular" : order === "latest" ? "updated" : undefined })}`,
    card: "article.cherri-list-card", link: "h2 a", next: "nav.pager a:contains(Next)", latest: true,
  },
  details: {
    title: ".cherri-detail h1", cover: ".cherri-detail__cover img", author: ".cherri-detail__copy > p > strong",
    genres: ".cherri-detail__chips a", status: ".cherri-detail__copy > p.eyebrow", synopsis: ".cherri-detail__description",
  },
  chapters: { link: "[data-chapter-list] a[data-chapter-row]", title: "strong", date: "time[datetime]" },
  pages: [["[data-cherri-reader] img[data-page]", "src"]],
});
