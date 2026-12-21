import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const HariMangaCoUk = new ZinMangaArtExtension({
  name: "HariManga.co.uk",
  baseUrl: "https://www.harimanga.co.uk",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  catalogPath: "/home",
});
