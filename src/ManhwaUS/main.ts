import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const ManhwaUS = new YiiMangaExtension({
  name: "ManhwaUS",
  baseUrl: "https://manhwaus.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "webtoon",
  searchParam: "s",
  popularPath: "webtoons",
  madaraLayout: true,
  pageSegment: true,
});
