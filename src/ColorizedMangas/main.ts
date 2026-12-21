import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const ColorizedMangas = new PublicHtmlExtension({
  name: "Colorized Mangas",
  baseUrl: "https://colorizedmangas.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  list: {
    path: () => "/", card: "div.lib-color-view a[href], div.lib-bw-view a[href]",
    link: "a", title: "h3", searchAttribute: "",
  },
  details: {
    cover: "aside img", synopsis: "aside p.border-t", author: "aside dl dt:contains(Author) + dd",
    field: ($, label) => label === "title" ? $("aside h1").first().text().replace(/^Colorized\s*/i, "").trim() : "",
  },
  chapters: { link: "div.space-y-4 section div.space-y-2 > a", numberFromTitle: true },
  pages: [["main img[src*=pages]", "src"]],
});
