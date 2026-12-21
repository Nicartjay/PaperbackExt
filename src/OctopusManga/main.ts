import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const OctopusManga = new MadaraExtension({
  name: "OctopusManga",
  baseUrl: "https://octopusmanga.com",
  useNewChapterEndpoint: true,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  loadMoreTemplate: "wp-manga/content/content-archive",
  useLoadMoreRequest: true,
});
