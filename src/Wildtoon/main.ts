import { ContentRating } from "@paperback/types";
import { MangaThemesiaExtension } from "../utils/mangathemesia/template";

export const Wildtoon = new MangaThemesiaExtension({
  name: "Wildtoon",
  baseUrl: "https://wildtoon.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaUrlDirectory: "/webtoon",
});
