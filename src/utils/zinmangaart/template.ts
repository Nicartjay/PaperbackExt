import { Chapter, ChapterDetails, SourceManga } from "@paperback/types";
import type { Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import { MadaraConfig, MadaraExtension } from "../madara/template";

interface ChapterListData {
  chapters: {
    chapter_slug: string;
    chapter_name: string;
    chapter_num?: number | null;
    updated_at?: string | null;
  }[];
  last_page: number;
}

/**
 * These sites use Madara-like HTML for browse and details, but provide the
 * chapter list through a paginated JSON endpoint. Keep the Paperback slug IDs
 * used by the previous Kun Manga Online and Zinmanga.net implementations.
 */
export class ZinMangaArtExtension extends MadaraExtension {
  constructor(config: Pick<MadaraConfig, "name" | "baseUrl" | "contentRating" | "langCode" | "catalogPath">) {
    super({
      ...config,
      catalogPath: config.catalogPath ?? "",
      discoverItemSelector: "div.page-item-detail, div.c-tabs-item__content",
      searchMangaUrlSelector: ".post-title a, .widget-title a",
      nextPageSelector: 'a[aria-label="Next"]',
      mangaDetailsTitleSelector: "div.post-title h1",
      mangaDetailsDescriptionSelector: ".description-summary .summary__content",
      pageListSelector: ".reading-content .page-break img",
      chapterUrlSuffix: "",
      publicPagesOnly: true,
    });
  }

  protected override imageFromElement(img: Cheerio<AnyNode>): string {
    return this.absoluteUrl(img.attr("data-backup") || "") ||
      super.imageFromElement(img);
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = sourceManga.mangaId.replace(/\/+$/, "").split("/").pop();
    if (!slug) return [];

    const chapters: Chapter[] = [];
    const seen = new Set<string>();
    let lastPage = 1;
    for (let page = 1; page <= lastPage; page++) {
      const [response, body] = await Application.scheduleRequest({
        url: `${this.baseUrl}/api/comics/${slug}/chapters?per_page=100&order=desc&page=${page}`,
        method: "GET",
        headers: { accept: "application/json" },
      });
      if (response.status >= 400) {
        throw new Error(`Could not load chapters (HTTP ${response.status}).`);
      }

      const { data } = JSON.parse(Application.arrayBufferToUTF8String(body)) as {
        data?: ChapterListData;
      };
      if (!data || !Array.isArray(data.chapters)) {
        throw new Error("Unexpected chapter list format.");
      }

      if (page === 1) lastPage = Math.min(Math.floor(data.last_page) || 1, 100);
      const count = chapters.length;
      for (const entry of data.chapters) {
        if (!entry.chapter_slug) continue;
        const chapterId = this.toSafeId(entry.chapter_slug);
        if (seen.has(chapterId)) continue;
        seen.add(chapterId);
        const chapterNumber =
          entry.chapter_num ?? Number(/(\d+(?:\.\d+)?)/.exec(entry.chapter_name)?.[1]);
        const updated = entry.updated_at ? new Date(entry.updated_at) : undefined;
        chapters.push({
          chapterId,
          sourceManga,
          title: entry.chapter_name,
          chapNum: Number.isFinite(chapterNumber) ? chapterNumber : 0,
          volume: 0,
          publishDate: updated && !Number.isNaN(updated.getTime()) ? updated : undefined,
          langCode: this.langCode,
        });
      }
      if (chapters.length === count) break;
    }
    return chapters;
  }

  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    // Some old saves contain a full relative chapter path instead of a slug.
    const id = chapter.chapterId;
    const url = id.startsWith("/manga/")
      ? `${this.baseUrl}${id}`
      : `${this.buildMangaUrl(chapter.sourceManga.mangaId).replace(/\/+$/, "")}/${id}/`;
    const $ = await this.fetchCheerio({ url, method: "GET" });
    const pages = $(this.pageListSelector)
      .map((_, element) => this.absoluteUrl($(element).attr("src") || ""))
      .get()
      .filter((src) => /^https?:\/\//i.test(src));
    if (!pages.length) throw new Error("No image pages found for this chapter.");
    return {
      id,
      mangaId: chapter.sourceManga.mangaId,
      pages: [...new Set(pages)],
    };
  }
}
