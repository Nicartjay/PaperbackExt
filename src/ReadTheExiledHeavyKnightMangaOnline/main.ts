import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadTheExiledHeavyKnightMangaOnline = new MangaCatalogExtension({
  name: "Read The Exiled Heavy Knight Manga Online",
  baseUrl: "https://w4.theexiledheavyknight.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "The Exiled Heavy Knight", url: "/" }],
  detailVariant: "openGraph",
  pageSelector: ".entry-content img, .post-single-content img",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com", "theexiledheavyknight.com", "pic.readkakegurui.com"],
  chapterSelector: "ul.scroll-sm a[href]",
  chapterTitleSelector: "span",
  descriptionSelector: ".right-content > p.wp-block-paragraph:not(:has(strong))",
});
