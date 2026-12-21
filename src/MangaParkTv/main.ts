import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const MangaParkTv = new MadaraExtension({
  name: "MangaPark.tv (unoriginal)",
  baseUrl: "https://mangapark.tv",
  contentRating: ContentRating.MATURE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
  useNewChapterEndpoint: true,
});
