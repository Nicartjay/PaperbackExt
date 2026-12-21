import { ContentRating } from "@paperback/types";
import { MangaThemesiaExtension } from "../utils/mangathemesia/template";

export const HentaiDesi = new MangaThemesiaExtension({
  name: "Hentai Desi",
  baseUrl: "https://hentaidesi.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
