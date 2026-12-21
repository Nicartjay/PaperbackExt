import { Chapter, ChapterDetails, ContentRating, SourceManga } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

class MangaBoltExtension extends PublicHtmlExtension {
  private readonly migrated = new Map<string, string>();

  constructor() {
    super({
      name: "MangaBolt",
      baseUrl: "https://mangabolt.com",
      contentRating: ContentRating.EVERYONE,
      langCode: "🇬🇧",
      list: {
        path: (page, order, title) => `/search?page=${page}${order === "latest" ? "&sort=updated" : ""}${title ? `&q=${encodeURIComponent(title)}` : ""}`,
        card: "article.series-card",
        link: "h3 a",
        cover: ".cover-link img",
        next: ".pagination a[rel=next]",
        latest: true,
      },
      details: {
        title: "section.series-overview h1",
        cover: ".series-overview .series-cover img",
        synopsis: ".series-overview .series-description",
        genres: ".series-overview .genre-list a",
        status: ".series-facts dt:contains(Status) + dd",
      },
      chapters: {
        query: "?chapters=all",
        link: "ol[data-full-chapters] li[data-chapter-entry] > a",
        title: ".chapter-row-copy",
        date: "time[datetime]",
      },
      pages: [["[data-reader-stage] [data-page-slot] img", "src"]],
    });
  }

  private async resolveSeries(id: string): Promise<string> {
    const slug = /^\/?manga\/([^/]+)\/?$/.exec(id)?.[1];
    if (!slug) return id;
    const known = this.migrated.get(id);
    if (known) return known;

    // Old IDs have the slug but not the new catalog's numeric series ID.
    // Only migrate if the site's search returns one exact slug match.
    const result = await this.getSearchResults({ title: slug.replace(/-/g, " "), metadata: undefined }, undefined);
    const matches = result.items.filter(({ mangaId }) => mangaId.split("/").filter(Boolean).pop() === slug);
    if (matches.length !== 1) throw new Error("This series moved. Search for it again in MangaBolt.");
    this.migrated.set(id, matches[0].mangaId);
    return matches[0].mangaId;
  }

  override async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const result = await super.getMangaDetails(await this.resolveSeries(mangaId));
    return { ...result, mangaId };
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const mangaId = await this.resolveSeries(sourceManga.mangaId);
    const chapters = await super.getChapters({ ...sourceManga, mangaId });
    return chapters.map((chapter) => ({ ...chapter, sourceManga }));
  }

  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    if (/^\/?chapter\//.test(chapter.chapterId)) {
      throw new Error("MangaBolt changed its chapter URLs. Refresh the chapter list.");
    }
    return super.getChapterDetails(chapter);
  }

  override getMangaShareUrl(mangaId: string): string {
    return super.getMangaShareUrl(this.migrated.get(mangaId) ?? mangaId);
  }
}

export const MangaBolt = new MangaBoltExtension();
