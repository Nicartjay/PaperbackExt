import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const MyReadingComic = new YiiMangaExtension({
  name: "MyReadingComic",
  baseUrl: "https://myreadingcomic.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "comic",
  searchParam: "q",
  popularPath: "porn-comics",
});
