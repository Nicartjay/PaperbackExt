import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const NovelCrow = new MadaraExtension({
  name: "NovelCrow",
  baseUrl: "https://novelcrow.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  publicPagesOnly: true,
  mangaSubString: "comic",
  catalogPath: "",
  catalogOrderParameter: "m_orderby",
  discoverItemSelector: "div.page-item-detail, div.c-tabs-item__content, .manga__item",
  mangaDetailsAuthorSelector: "div.artist-content > a",
  useNewChapterEndpoint: true,
});
