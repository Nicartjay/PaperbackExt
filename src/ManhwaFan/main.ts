import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const ManhwaFan = new ZinMangaArtExtension({
  name: "ManhwaFan",
  baseUrl: "https://www.manhwafan.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  catalogPath: "/home",
});
