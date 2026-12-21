import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const KunMangaCoUk = new ZinMangaArtExtension({
  name: "KunManga.co.uk",
  baseUrl: "https://www.kunmanga.co.uk",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  catalogPath: "/home",
});
