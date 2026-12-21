import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const Manhwaddict = new YiiMangaExtension({
  name: "Manhwaddict",
  baseUrl: "https://manhwaddict.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manga",
  searchParam: "q",
});
