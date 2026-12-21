import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const ZipComic = new PublicHtmlExtension({
  name: "ZipComic",
  baseUrl: "https://www.zipcomic.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, title) => title
      ? `/search?kwd=${encodeURIComponent(title)}&p=${page}` : `/status/ongoing?p=${page}`,
    card: ".block-content .row.push-50-t:has(h3 > a)",
    link: "h3 > a",
    next: "ul.pagination li.active + li a",
  },
  details: {
    title: ".block-content .col-md-9 > h1",
    cover: ".block-content .col-md-3 > img",
    synopsis: ".block-content .col-md-9 > div.push-10-t:not(:has(strong))",
    status: "strong:contains(Status:) + *",
    genres: "a[href^='/genre/']",
  },
  chapters: { link: ".block-content table tr td > a", date: "td:last-child" },
  pages: [["#images img", "src"]],
});
