import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const Hentai20Lol = new YiiMangaExtension({
  name: "Hentai20 (Unoriginal)",
  baseUrl: "https://hentai20.lol",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manga",
  searchParam: "s",
  popularPath: "manga-lists",
});
