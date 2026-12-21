import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const Pornhwaz = new MadaraExtension({
  name: "Pornhwaz",
  baseUrl: "https://www.pornhwaz.com",
  contentRating: ContentRating.MATURE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
});
