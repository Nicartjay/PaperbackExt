import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const KunMangaOnline = new ZinMangaArtExtension({
  name: "Kun Manga Online",
  baseUrl: "https://www.kunmanga.online",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
