import { Chapter, ContentRating, SourceManga } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

class GEDEComixExtension extends MadaraExtension {
  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const chapters = await super.getChapters(sourceManga);
    const names = new Set(chapters.map((chapter) => chapter.title));
    for (const chapter of chapters) {
      if (chapter.title && names.has(`${chapter.title} 2`)) chapter.chapNum = 1;
    }
    return chapters;
  }
}

export const GEDEComix = new GEDEComixExtension({
  name: "GEDE Comix",
  baseUrl: "https://gedecomix.com",
  mangaSubString: "porncomic",
  useNewChapterEndpoint: true,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  catalogThumbnailSelector: "img:not([data-eio])",
  mangaDetailsTitleSelector: ".mc-hero__title",
  mangaDetailsThumbnailSelector: ".mc-hero__cover img",
  mangaDetailsAuthorSelector: ".mc-terms a[href*='/comics-author/']",
  mangaDetailsArtistSelector: ".mc-terms a[href*='/comics-artist/']",
  mangaDetailsStatusSelector: ".mc-hero__chips .mc-tag--status",
  mangaDetailsDescriptionSelector: ".mc-summary__text",
  mangaDetailsGenreSelector: ".mc-terms a[href*='/comics-genre/']",
  mangaDetailsTagSelector: ".mc-terms a[href*='/comics-tag/']",
  mangaDetailsAltNameSelector: ".mc-hero__alt",
  chapterDateSelector: "span.chapter-release-date .timediff",
  pageListSelector: ".mc-rpage",
  publicPagesOnly: true,
});
