import { ContentRating } from "@paperback/types";
import { YiiMangaExtension } from "../utils/public-html/yii";

export const YaoiScanMe = new YiiMangaExtension({
  name: "YaoiScan (Unoriginal)",
  baseUrl: "https://yaoiscan.me",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaPath: "read",
  searchParam: "q",
});
