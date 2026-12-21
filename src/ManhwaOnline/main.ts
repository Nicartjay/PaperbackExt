import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const ManhwaOnline = new YiiMangaExtension({
  name: "ManhwaOnline",
  baseUrl: "https://manhwaonline.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manga",
  searchParam: "s",
  popularPath: "webtoons",
});
