import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const Manhwa18Tx = new YiiMangaExtension({
  name: "Manhwa18TX",
  baseUrl: "https://manhwa18tx.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manhwa",
  searchParam: "q",
});
