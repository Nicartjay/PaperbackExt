import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const FourPornComic = new YiiMangaExtension({
  name: "4PornComic",
  baseUrl: "https://4porncomic.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "comic",
  searchParam: "q",
  popularPath: "porn-comics",
});
