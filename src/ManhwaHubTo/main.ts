import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const ManhwaHubTo = new MadaraExtension({
  name: "ManhwaHub.to",
  baseUrl: "https://manhwahub.to",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  mangaSubString: "manhwa",
  chapterEndpoint: "wp-manga-get-chapters",
});
