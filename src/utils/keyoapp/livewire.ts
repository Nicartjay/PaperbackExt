import {
  Chapter,
  ChapterDetails,
  DiscoverSection,
  DiscoverSectionItem,
  Metadata,
  PagedResults,
  SearchQuery,
  SearchResultItem,
  SourceManga,
  TagSection,
} from "@paperback/types";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import { KeyoappConfig, KeyoappExtension } from "./template";

export interface KeyoappLivewireConfig extends KeyoappConfig {
  /**
   * Always omit paid/locked chapters instead of consulting the shared
   * `showPaidChapters` setting. Defaults to `true`.
   */
  omitPaidChapters?: boolean;
}

const DEFAULT_PAID_SELECTOR = "img[alt~='Coin'], img[src*='star-circle']";
const PAGE_SIZE = 20;

/*
 * Upstream `lib-multisrc/keyoapp/.../KeyoappLivewire.kt`.
 * Livewire-backed Keyoapp sites serve paginated listings at `/search?sort=popular&page=N`
 * and `/latest?page=N`, use plain `<img alt="... cover">` covers, and embed free
 * chapter pages in `[x-data^='immersiveReader']` as `JSON.parse('[{"path":...}]')`.
 */
export class KeyoappLivewireExtension extends KeyoappExtension {
  private readonly omitPaidChapters: boolean;

  constructor(config: KeyoappLivewireConfig) {
    super({
      ...config,
      paidChapterSelector: config.paidChapterSelector ?? DEFAULT_PAID_SELECTOR,
    });
    this.omitPaidChapters = config.omitPaidChapters ?? true;
  }

  override async getDiscoverSections(): Promise<DiscoverSection[]> {
    return super.getDiscoverSections();
  }

  override async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;

    if (section.id === "latest_section") {
      const $ = await this.fetchCheerio({
        url: `${this.baseUrl}/latest?page=${page}`,
        method: "GET",
      });
      const cards = $("div.grid > div.group");
      const items = this.parseCards($, cards).map((item) => ({
        type: "simpleCarouselItem" as const,
        ...item,
        metadata: undefined,
      }));
      const hasNext = $("a[href*='?page=']").length > 0;
      return { items, metadata: hasNext ? { page: page + 1 } : undefined };
    }

    if (section.id === "popular_section") {
      const $ = await this.fetchCheerio({
        url: `${this.baseUrl}/search?sort=popular&page=${page}`,
        method: "GET",
      });
      const entries = $("main#main-content [wire\\:key*='serie']");
      const items = this.parseCards($, entries).map((item) => ({
        type: "featuredCarouselItem" as const,
        ...item,
        metadata: undefined,
      }));
      return {
        items,
        metadata: entries.length >= PAGE_SIZE ? { page: page + 1 } : undefined,
      };
    }

    return { items: [] };
  }

  override async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const params: string[] = [];
    if (page > 1) params.push(`page=${page}`);
    const title = (query.title ?? "").trim().slice(0, 100);
    if (title) params.push(`title=${encodeURIComponent(title)}`);
    const qs = params.length ? `?${params.join("&")}` : "";

    const $ = await this.fetchCheerio({
      url: `${this.baseUrl}/search${qs}`,
      method: "GET",
    });
    const entries = $("main#main-content [wire\\:key*='serie']");
    const items: SearchResultItem[] = this.parseCards($, entries).map((item) => ({
      ...item,
      subtitle: undefined,
      metadata: undefined,
    }));
    return {
      items,
      metadata: entries.length >= PAGE_SIZE ? { page: page + 1 } : undefined,
    };
  }

  override async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const url = this.getMangaShareUrl(mangaId);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const title = $("div.grid > h1, h1").first().text().trim();
    const thumbnailUrl = this.coverUrl($("html"));
    const synopsis = $("#expand_content p").first().text().trim();

    const altNames: string[] = [];
    $("details[data-testid='series-other-names'] li.select-all").each((_, el) => {
      const value = $(el).text().trim();
      if (value && value !== "No alternative titles.") altNames.push(value);
    });

    let description = synopsis;
    if (altNames.length > 0) {
      if (description) description += "\n\n";
      description +=
        "Alternative Titles:\n" + altNames.map((t) => `- ${t}`).join("\n");
    }

    const statusText = $("a[aria-label='Status']").first().text().trim();
    const typeText = $("a[aria-label='Type']").first().text().trim();
    const author = cleanField($("dt:contains('Author') + dd").first().text());
    const artist = cleanField($("dt:contains('Artist') + dd").first().text());

    const genres: string[] = [];
    if (typeText) genres.push(titleCase(typeText));
    $("div:has(> h1) a[href*='/genres/']").each((_, el) => {
      const g = $(el).text().trim().replace(/,$/, "");
      if (g) genres.push(g);
    });

    const uniqueGenres = [...new Set(genres)];
    const tagGroups: TagSection[] = uniqueGenres.length
      ? [
          {
            id: "genres",
            title: "Genres",
            tags: uniqueGenres.map((g) => ({
              id: g.toLowerCase().replace(/\s+/g, "-"),
              title: g,
            })),
          },
        ]
      : [];

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: title,
        secondaryTitles: altNames,
        thumbnailUrl,
        author: author || undefined,
        artist: artist || undefined,
        synopsis: description,
        contentRating: this.contentRating,
        status: parseStatus(statusText),
        tagGroups,
        shareUrl: url,
      },
    };
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const mangaId = sourceManga.mangaId;
    const url = this.getMangaShareUrl(mangaId);
    const $ = await this.fetchCheerio({ url, method: "GET" });
    const chapters: Chapter[] = [];
    const seen = new Set<string>();

    $("#chapters > a, #chapters > div").each((_, element) => {
      const el = $(element);
      if (el.find(".text-sm span").text().toLowerCase().includes("upcoming")) {
        return;
      }

      const isPaid = el.find(this.paidChapterSelector).length > 0;
      if (isPaid && this.omitPaidChapters) return;

      const href = el.is("a[href]")
        ? el.attr("href") || ""
        : el.find("a[href]").first().attr("href") || "";
      if (!href) return;

      const chapterId = this.safeChapterId(href);
      if (!chapterId || seen.has(chapterId)) return;
      seen.add(chapterId);

      let chapterTitle = el.find(".text-sm").first().text().trim();
      if (!chapterTitle) chapterTitle = el.text().trim();
      if (isPaid) chapterTitle = `🔒 ${chapterTitle}`;

      const numMatch =
        chapterTitle.match(/chapter[.\s-]*(\d+(?:\.\d+)?)/i) ??
        chapterTitle.match(/(\d+(?:\.\d+)?)/);
      const chapNum = numMatch ? parseFloat(numMatch[1]) : 0;

      const dateText = el.find(".text-xs").first().text().trim();
      chapters.push({
        chapterId,
        sourceManga,
        title: chapterTitle,
        volume: 0,
        chapNum,
        publishDate: parseRelativeOrAbsoluteDate(dateText),
        langCode: this.langCode,
      });
    });

    return chapters;
  }

  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = `${this.baseUrl}/${chapter.chapterId}/`;
    const $ = await this.fetchCheerio({ url, method: "GET" });
    const xData = $("[x-data^='immersiveReader']").first().attr("x-data") ?? "";
    const pages = parseImmersiveReaderPages(xData);

    const uniquePages = [...new Set(pages.map((p) => this.absUrl(p)).filter(Boolean))];
    if (uniquePages.length === 0) {
      throw new Error(
        "No publicly available pages found for this chapter (it may be locked).",
      );
    }

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages: uniquePages,
    };
  }

  private parseCards(
    $: CheerioAPI,
    elements: Cheerio<AnyNode>,
  ): { mangaId: string; title: string; imageUrl: string }[] {
    const items: { mangaId: string; title: string; imageUrl: string }[] = [];
    const seen = new Set<string>();

    elements.each((_, el) => {
      const unit = $(el);
      const isNovel =
        unit.find("[data-type='novel' i], [aria-label='novel' i]").length > 0 ||
        unit
          .find("span")
          .toArray()
          .some((span) => $(span).text().trim().toLowerCase() === "novel");
      if (isNovel) {
        return;
      }

      const link = unit.find("a[href]").first();
      const href = link.attr("href") ?? "";
      const mangaId = this.safeMangaId(href);
      const title = (link.attr("title") || link.text()).trim();
      const imageUrl = this.coverUrl(unit);

      if (!mangaId || !title || seen.has(mangaId)) return;
      seen.add(mangaId);
      items.push({ mangaId, title, imageUrl });
    });

    return items;
  }

  private coverUrl(scope: Cheerio<AnyNode>): string {
    const img = scope.find("img[alt$=' cover']").first();
    const src = (
      img.attr("data-lazy-src") ||
      img.attr("data-src") ||
      img.attr("src") ||
      ""
    ).trim();
    return this.absUrl(src);
  }

  private absUrl(src: string): string {
    const value = src.trim();
    if (!value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("//")) return `https:${value}`;
    return value.startsWith("/")
      ? `${this.baseUrl}${value}`
      : `${this.baseUrl}/${value}`;
  }

  private safeMangaId(href: string): string {
    const cleaned = href.replace(/[?#].*$/, "").replace(/\/+$/, "");
    const idx = cleaned.indexOf("/series/");
    const slug =
      idx !== -1
        ? cleaned.slice(idx + "/series/".length).split("/")[0]
        : (cleaned.split("/").pop() ?? "");
    return toSafeId(slug);
  }

  private safeChapterId(href: string): string {
    const cleaned = href
      .replace(/[?#].*$/, "")
      .replace(/^https?:\/\/[^/]+/i, "")
      .replace(/^\/+|\/+$/g, "");
    return toSafeId(cleaned);
  }
}

function parseImmersiveReaderPages(xData: string): string[] {
  const start = xData.indexOf("JSON.parse('");
  if (start === -1) return [];
  const after = xData.slice(start + "JSON.parse('".length);
  // Read single-quoted JS string literal respecting backslash escapes.
  let raw = "";
  let escaped = false;
  for (let i = 0; i < after.length; i++) {
    const ch = after[i];
    if (escaped) {
      raw += "\\" + ch;
      escaped = false;
    } else if (ch === "\\") {
      escaped = true;
    } else if (ch === "'") {
      break;
    } else {
      raw += ch;
    }
  }
  if (!raw) return [];
  try {
    const unescaped = raw
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\\//g, "/")
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\\/g, "\\");
    const parsed = JSON.parse(unescaped) as { path?: unknown }[];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) =>
      typeof entry?.path === "string" && entry.path ? [entry.path] : [],
    );
  } catch {
    return [];
  }
}

function toSafeId(slug: string): string {
  return slug.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g, (c) => {
    const enc = encodeURIComponent(c);
    if (enc !== c) return enc;
    return "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
  });
}

function cleanField(value: string): string {
  const v = value.trim();
  if (!v || v === "-" || v.toLowerCase() === "n/a") return "";
  return v;
}

function titleCase(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function parseStatus(status: string): string {
  const s = status.toLowerCase().trim();
  if (!s) return "Unknown";
  if (s.includes("complet")) return "Completed";
  if (s.includes("ongoing") || s.includes("on going")) return "Ongoing";
  if (s.includes("hiatus") || s.includes("pause")) return "Hiatus";
  if (s.includes("cancel") || s.includes("drop")) return "Cancelled";
  return "Unknown";
}

function parseRelativeOrAbsoluteDate(dateText: string): Date {
  if (!dateText) return new Date();
  const direct = new Date(dateText);
  if (!Number.isNaN(direct.getTime())) return direct;
  const now = new Date();
  const m = dateText.toLowerCase().match(/(a|an|one|\d+)\s*([a-z]+)\s+ago/);
  if (m) {
    const amount =
      m[1] === "a" || m[1] === "an" || m[1] === "one" ? 1 : parseInt(m[1], 10);
    const unitMs: Record<string, number> = {
      s: 1000, sec: 1000, secs: 1000, second: 1000, seconds: 1000,
      m: 60000, min: 60000, mins: 60000, minute: 60000, minutes: 60000,
      h: 3600000, hr: 3600000, hrs: 3600000, hour: 3600000, hours: 3600000,
      d: 86400000, day: 86400000, days: 86400000,
      w: 604800000, wk: 604800000, week: 604800000, weeks: 604800000,
      mo: 2592000000, month: 2592000000, months: 2592000000,
      y: 31536000000, yr: 31536000000, year: 31536000000, years: 31536000000,
    };
    const ms = unitMs[m[2]];
    if (ms !== undefined && !Number.isNaN(amount)) {
      return new Date(now.getTime() - amount * ms);
    }
  }
  return now;
}
