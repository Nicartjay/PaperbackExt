import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const RubyComics = new MadaraExtension({
  name: "Ruby Comics",
  baseUrl: "https://rubycomics.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  useNewChapterEndpoint: true,
  useLoadMoreRequest: true,
  loadMoreTemplate: "wp-manga/content/content-archive",
  mangaDetailsDescriptionSelector: "div.description-summary div.limit-html",
});
