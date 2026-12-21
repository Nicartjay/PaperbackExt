import { ContentRating } from "@paperback/types";
import { MangaThemesiaExtension } from "../utils/mangathemesia/template";

export const HentaiDeck = new MangaThemesiaExtension({
  name: "HentaiDeck",
  baseUrl: "https://hentaideck.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
