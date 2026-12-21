import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const TowerOfGodMangaOnline = new MangaCatalogExtension({
  name: "Tower Of God Manga Online",
  baseUrl: "https://w85.thetowerofgod.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "Tower of God", url: "/" }],
  detailVariant: "openGraph",
  chapterSelector: "a[href*='/manga/tower-of-god-chapter-']",
  chapterNumber: (_name, id) => {
    const number = /chapter-(\d+(?:\.\d+)?)/.exec(id)?.[1];
    return number ? Number(number) : undefined;
  },
  pageSelector: "img[src*='blogger.googleusercontent.com'], img[src*='bp.blogspot.com']",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com"],
});
