import { ContentRating } from "@paperback/types";
import { MangaThemesiaExtension } from "../utils/mangathemesia/template";

export const AsterScans = new MangaThemesiaExtension({
  name: "Aster Scans",
  baseUrl: "https://asterscans.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
});
