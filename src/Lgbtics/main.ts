import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const Lgbtics = new MadaraExtension({
  name: "Lgbtics",
  baseUrl: "https://lgbtics.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  mangaSubString: "comic",
  nextPageSelector: "a.next.page-numbers, a[rel=next], .wp-pagenavi a.next",
});
