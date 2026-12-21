import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const HunlightComics = new MadaraExtension({
  name: "Hunlight Comics",
  baseUrl: "https://hunlightcomics.com",
  contentRating: ContentRating.MATURE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
  useNewChapterEndpoint: true,
});
