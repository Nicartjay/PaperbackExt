import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const ZinmangaNet = new ZinMangaArtExtension({
  name: "Zinmanga.net",
  baseUrl: "https://www.zinmanga.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
