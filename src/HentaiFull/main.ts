import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const HentaiFull = new PublicHtmlExtension({
  name: "HentaiFull",
  baseUrl: "https://hentaifull.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/${encodeURIComponent(title)}.html?page=${page}`
      : order === "popular" ? "/" : `/?page=${page}`,
    card: ".main-content .list_wrap li:has(.hentai-cover), .ep-sidebar .list-sidebar li",
    link: ".title a, .tit a", next: ".pagination li.active + li a", latest: true,
  },
  details: {
    title: ".main-head h1", cover: ".comic-thumb-detail img", synopsis: ".desc",
    author: ".hentai-info .line:has(.line-text:contains(Author)) .line-content a",
    artist: ".hentai-info .line:has(.line-text:contains(Artist)) .line-content a",
    genres: ".hentai-info .line:has(.line-text:contains(Genre)) .line-content a",
    status: ".hentai-info .line:has(.line-text:contains(Status:)) .line-content",
  },
  chapters: { link: "#chapter-list .citem a", date: ".time" },
  pages: [[".chapter-content .item-photo img", "src"]],
});
