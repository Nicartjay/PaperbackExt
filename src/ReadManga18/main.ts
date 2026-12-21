import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const ReadManga18 = new YiiMangaExtension({
  name: "ReadManga18",
  baseUrl: "https://readmanga18.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "manga",
  searchParam: "s",
  madaraLayout: true,
});
