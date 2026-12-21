import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const MangaHot = new MadaraExtension({
  name: "MangaHot",
  baseUrl: "https://mangahot.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  chapterEndpoint: "wp-manga-get-chapters",
});
