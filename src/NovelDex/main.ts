import { ContentRating } from "@paperback/types";
import { VineThemeExtension } from "../utils/vinetheme/template";

export const NovelDex = new VineThemeExtension({
  name: "NovelDex",
  baseUrl: "https://noveldex.io",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
