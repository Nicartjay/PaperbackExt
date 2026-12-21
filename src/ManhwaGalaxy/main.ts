import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const ManhwaGalaxy = new YiiMangaExtension({
  name: "ManhwaGalaxy",
  baseUrl: "https://manhwagalaxy.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manhwa",
  searchParam: "q",
});
