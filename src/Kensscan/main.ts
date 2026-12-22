import {
  Chapter,
  ChapterDetails,
  ContentRating,
  SourceManga,
  TagSection,
} from "@paperback/types";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import { MadaraExtension } from "../utils/madara/template";

const NON_WORD_REGEX = /[^\p{L}\p{N}]+/gu;

class KensscanExtension extends MadaraExtension {
  override async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const mangaUrl = this.buildMangaUrl(mangaId);
    const details = await super.getMangaDetails(mangaId);
    const $ = await this.fetchCheerio({ url: mangaUrl, method: "GET" });

    const ogImage = $("meta[property='og:image']").attr("content")?.trim();
    if (ogImage) {
      details.mangaInfo.thumbnailUrl = this.absoluteUrl(ogImage);
    }

    // Series page omits author, artist, genres, status, and alternative titles;
    // upstream enriches them from the matching search card (truncated to 9 words).
    const card = await this.findSearchCard(
      mangaUrl,
      details.mangaInfo.primaryTitle,
    );
    if (card) {
      const { $card, el } = card;
      const author = el
        .find(".mg_author .summary-content a")
        .map((_, a) => $card(a).text().trim())
        .get()
        .filter(Boolean)
        .join(", ");
      const artist = el
        .find(".mg_artists .summary-content a")
        .map((_, a) => $card(a).text().trim())
        .get()
        .filter(Boolean)
        .join(", ");
      const genres = el
        .find(".mg_genres a")
        .map((_, a) => $card(a).text().trim())
        .get()
        .filter(Boolean);
      const statusText = el.find(".mg_status .summary-content").first().text().trim();
      const alt = el.find(".mg_alternative .summary-content").first().text().trim();

      if (author) details.mangaInfo.author = author;
      if (artist) details.mangaInfo.artist = artist;
      if (statusText) details.mangaInfo.status = this.parseStatus(statusText);
      if (genres.length > 0) {
        const tagGroups: TagSection[] = [
          {
            id: "genres",
            title: "Genres",
            tags: [...new Set(genres)].map((g) => ({
              id: g.toLowerCase().replace(/\s+/g, "-"),
              title: g,
            })),
          },
        ];
        details.mangaInfo.tagGroups = tagGroups;
      }
      if (
        alt &&
        alt !== details.mangaInfo.primaryTitle &&
        !/updating/i.test(alt)
      ) {
        details.mangaInfo.secondaryTitles = [
          ...new Set([...(details.mangaInfo.secondaryTitles ?? []), alt]),
        ];
      }
    }

    return details;
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const mangaId = sourceManga.mangaId;
    const mangaUrl = this.buildMangaUrl(mangaId);
    const $ = await this.fetchCheerio({ url: mangaUrl, method: "GET" });
    const chapters: Chapter[] = [];
    const seen = new Set<string>();

    $(this.chapterListSelector).each((_, element) => {
      const el = $(element);
      // Omit VIP early access chapters (public chapters only).
      if (el.hasClass("kvp-row--locked")) return;

      const link = el.is("a") ? el : el.find("a").first();
      const href = link.attr("href")?.trim() ?? "";
      if (!href || href.startsWith("#") || /^javascript:/i.test(href)) return;

      const chapterId = this.parseChapterId(href, mangaId);
      if (!chapterId || seen.has(chapterId)) return;
      seen.add(chapterId);

      const chapterTitle = link.text().trim();
      const numMatch =
        chapterTitle.match(/(?:chapter|episode|ch)[.\s-]*(\d+(?:\.\d+)?)/i) ??
        chapterId.match(/(?:chapter|episode|ch)-(\d+(?:[.-]\d+)?)/i) ??
        chapterTitle.match(/(\d+(?:\.\d+)?)/);
      const chapNum = numMatch
        ? parseFloat(numMatch[1].replace("-", "."))
        : 0;

      const dateEl = el.find(this.chapterDateSelector).first();
      const dateText =
        dateEl.find("img:not(.thumb)").attr("alt")?.trim() ||
        dateEl.find("a[title]").attr("title")?.trim() ||
        dateEl.clone().find(".views").remove().end().text().trim();

      chapters.push({
        chapterId,
        sourceManga,
        title: chapterTitle,
        volume: 0,
        chapNum,
        publishDate: this.parseDate(dateText),
        langCode: this.langCode,
      });
    });

    return chapters;
  }

  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const decodedId = this.safeDecode(chapter.chapterId);
    const base = decodedId.startsWith("/")
      ? `${this.baseUrl.replace(/\/+$/, "")}${decodedId}`
      : `${this.buildMangaUrl(chapter.sourceManga.mangaId).replace(/\/+$/, "")}/${decodedId}`;
    const url = `${base.replace(/\/+$/, "")}/`;

    const $ = await this.fetchCheerio({ url, method: "GET" });
    if ($("section.kvp-lock").length > 0) {
      throw new Error(
        "VIP early access chapter is not publicly readable.",
      );
    }

    const pages: string[] = [];
    $(this.pageListSelector).each((_, element) => {
      const el = $(element);
      const img = el.is("img") ? el : el.find("img").first();
      const image = this.imageFromElement(img);
      if (image) pages.push(image);
    });

    const uniquePages = [...new Set(pages)];
    if (uniquePages.length === 0) {
      throw new Error("No publicly available pages found for this chapter.");
    }

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages: uniquePages,
    };
  }

  private async findSearchCard(
    mangaUrl: string,
    title: string,
  ): Promise<{ $card: CheerioAPI; el: Cheerio<AnyNode> } | undefined> {
    const targetPath = pathOf(mangaUrl);
    if (!targetPath) return undefined;
    const query = title
      .split(NON_WORD_REGEX)
      .filter(Boolean)
      .slice(0, 9)
      .join(" ");
    if (!query) return undefined;

    try {
      const searchUrl = `${this.baseUrl.replace(/\/+$/, "")}/?s=${encodeURIComponent(query)}&post_type=wp-manga`;
      const $card = await this.fetchCheerio({ url: searchUrl, method: "GET" });
      let matched: Cheerio<AnyNode> | undefined;
      $card(".c-tabs-item__content").each((_, node) => {
        if (matched) return;
        const el = $card(node);
        const href = el.find(".post-title a").first().attr("href") ?? "";
        if (pathOf(href) === targetPath) matched = el;
      });
      return matched ? { $card, el: matched } : undefined;
    } catch {
      return undefined;
    }
  }
}

function pathOf(url: string): string {
  const withoutOrigin = url
    .trim()
    .replace(/[?#].*$/, "")
    .replace(/^https?:\/\/[^/]+/i, "");
  if (!withoutOrigin) return "";
  const normalized = withoutOrigin.startsWith("/")
    ? withoutOrigin
    : `/${withoutOrigin}`;
  return normalized.endsWith("/") ? normalized : `${normalized}/`;
}

export const Kensscan = new KensscanExtension({
  name: "Kensscan",
  baseUrl: "https://kensscan.com",
  useNewChapterEndpoint: false,
  publicPagesOnly: true,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  chapterUrlSuffix: "",
  discoverItemSelector: "div.manga-item, .c-tabs-item__content",
  searchMangaUrlSelector: "h3.manga-title a, .post-title a",
  nextPageSelector: "a.next.page-numbers",
  mangaDetailsTitleSelector: "h1.title",
  mangaDetailsDescriptionSelector: "div.manga-meta-item.description",
});
