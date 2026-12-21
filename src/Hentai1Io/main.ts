import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const Hentai1Io = new MadaraExtension({
  name: "Hentai1.io",
  baseUrl: "https://hentai1.io",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  nextPageSelector: "a.next.page-numbers, a[rel=next], .wp-pagenavi a.next",
});
