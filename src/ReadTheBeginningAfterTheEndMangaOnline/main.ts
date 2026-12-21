import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadTheBeginningAfterTheEndMangaOnline = new MangaCatalogExtension({
  name: "Read The Beginning After The End Manga Online",
  baseUrl: "https://w22.thebeginningaftertheendmanga.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "The Beginning After The End", url: "/" }],
  detailVariant: "openGraph",
  pageSelector: ".entry-content img, .post-single-content img",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com", "thebeginningaftertheendmanga.com"],
  chapterSelector: ".kt-svg-icon-list a[href]",
});
