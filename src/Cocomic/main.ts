import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const Cocomic = new MadaraExtension({
  name: "Cocomic",
  baseUrl: "https://cocomic.co",
  useNewChapterEndpoint: true,
  mangaDetailsTitleSelector: "h1.asura-series-title, .post-title h1",
  mangaDetailsAuthorSelector: ".asura-chip-author .author-name-text",
  mangaDetailsArtistSelector: ".asura-chip:has(.chip-label:contains(Artist)) .chip-val",
  mangaDetailsStatusSelector: ".asura-badge-status",
  mangaDetailsDescriptionSelector: ".asura-synopsis-content",
  mangaDetailsThumbnailSelector: "img.asura-poster-img",
  mangaDetailsGenreSelector: "a.asura-genre-tag",
  mangaDetailsAltNameSelector: "p.asura-series-alt-title",
  chapterListSelector: "li.wp-manga-chapter:not(.premium)",
  pageListSelector: "div.asura-stream-images img, .reading-content .page-break img",
  publicPagesOnly: true,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
