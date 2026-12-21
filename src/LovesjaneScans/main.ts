import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const LovesjaneScans = new MadaraExtension({
  name: "Lovesjane Scans",
  baseUrl: "https://lovesjane.site",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  chapterEndpoint: "paged",
});
