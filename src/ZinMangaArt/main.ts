import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const ZinMangaArt = new ZinMangaArtExtension({
  name: "ZinManga.art",
  baseUrl: "https://www.zinmanga.art",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
