import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const RuriDragonMangaOnline = new MangaCatalogExtension({
  name: "RuriDragon Manga Online",
  baseUrl: "https://w2.ruridragon.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "RuriDragon", url: "/" }],
  detailVariant: "openGraph",
  chapterSelector: "#ceo_latest_comics_widget-3 a[href]",
  pageSelector: ".entry-content img, .post-single-content img",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com", "ruridragon.com"],
});
