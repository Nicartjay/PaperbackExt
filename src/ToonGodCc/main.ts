import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const ToonGodCc = new YiiMangaExtension({
  name: "ToonGod (Unoriginal)",
  baseUrl: "https://toongod.cc",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "webtoon",
  searchParam: "s",
  popularPath: "webtoons",
});
