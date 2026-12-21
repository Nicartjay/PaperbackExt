import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const HariMangaUsCom = new ZinMangaArtExtension({
  name: "HariManga.us.com",
  baseUrl: "https://www.harimanga.us.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  catalogPath: "/home",
});
