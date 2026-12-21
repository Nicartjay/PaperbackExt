import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const Manhwa18Today = new MadaraExtension({
  name: "Manhwa18.today",
  baseUrl: "https://www.manhwa18.today",
  contentRating: ContentRating.MATURE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
  useNewChapterEndpoint: true,
});
