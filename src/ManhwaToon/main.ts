import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const ManhwaToon = new MadaraExtension({
  name: "Manhwa Toon",
  baseUrl: "https://www.manhwatoon.com",
  useNewChapterEndpoint: true,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  mangaSubString: "manhwa",
  discoverItemSelector: "article.ember-card",
  popularMangaUrlSelector: "h3 a",
  searchMangaUrlSelector: "h3 a",
  mangaDetailsTitleSelector: ".mt-detail-info h1",
  mangaDetailsThumbnailSelector: ".mt-detail-cover img",
  mangaDetailsStatusSelector: ".mt-information dt:contains(Status) + dd",
  mangaDetailsAuthorSelector: ".mt-creators a[href*='/manhwa-author/']",
  mangaDetailsArtistSelector: ".mt-creators a[href*='/manhwa-artist/']",
  mangaDetailsGenreSelector: ".mt-detail-genres a",
  mangaDetailsAltNameSelector: "details.mt-alternative p",
});
