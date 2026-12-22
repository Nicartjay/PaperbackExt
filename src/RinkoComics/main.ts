import {
  BasicRateLimiter,
  Chapter,
  ChapterDetails,
  ChapterProviding,
  CloudflareBypassRequestProviding,
  CloudflareError,
  ContentRating,
  Cookie,
  CookieStorageInterceptor,
  DiscoverSection,
  DiscoverSectionItem,
  DiscoverSectionProviding,
  DiscoverSectionType,
  Extension,
  MangaProviding,
  Metadata,
  PagedResults,
  PaperbackInterceptor,
  Request,
  Response,
  SearchQuery,
  SearchResultItem,
  SearchResultsProviding,
  SourceManga,
  TagSection,
} from "@paperback/types";
import * as cheerio from "cheerio";
import { CheerioAPI, Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import * as htmlparser2 from "htmlparser2";

const BASE_URL = "https://rinkocomics.com";

const AJAX_PATH = "/wp-admin/admin-ajax.php";
const LOCK_PREFIX = "🔒 ";
const LOCK_SUFFIX = "#lock";
const NONCE_REGEX = /"nonce":"([^"]+)"/;

interface RinkoComicsMetadata {
  page?: number;
  genre?: string;
  sort?: string;
  status?: string;
}

const SORT_POPULAR = "views";
const SORT_LATEST = "updated";

class RinkoComicsInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    request.headers = {
      ...request.headers,
      referer: `${BASE_URL}/`,
      origin: BASE_URL,
      "user-agent": await Application.getDefaultUserAgent(),
      accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "accept-language": "en-US,en;q=0.5",
    };
    return request;
  }

  override async interceptResponse(
    request: Request,
    response: Response,
    data: ArrayBuffer,
  ): Promise<ArrayBuffer> {
    if (response.headers?.["cf-mitigated"] === "challenge") {
      throw new CloudflareError({
        url: request.url,
        method: request.method ?? "GET",
        headers: {
          "user-agent": await Application.getDefaultUserAgent(),
        },
      });
    }
    return data;
  }
}

type RinkoComicsImplementation = Extension &
  SearchResultsProviding &
  MangaProviding &
  ChapterProviding &
  CloudflareBypassRequestProviding &
  DiscoverSectionProviding;

export class RinkoComicsExtension implements RinkoComicsImplementation {
  requestManager = new RinkoComicsInterceptor("main");
  cookieStorageInterceptor = new CookieStorageInterceptor({
    storage: "stateManager",
  });
  globalRateLimiter = new BasicRateLimiter("rateLimiter", {
    numberOfRequests: 2,
    bufferInterval: 1,
    ignoreImages: true,
  });

  async initialise(): Promise<void> {
    this.requestManager.registerInterceptor();
    this.cookieStorageInterceptor.registerInterceptor();
    this.globalRateLimiter.registerInterceptor();
  }

  // ----------------------------------------------------------------
  // Discover sections
  // ----------------------------------------------------------------

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      {
        id: "popular",
        title: "Most Viewed",
        type: DiscoverSectionType.featured,
      },
      {
        id: "latest",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      },
      {
        id: "genres",
        title: "Genres",
        type: DiscoverSectionType.genres,
      },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    if (section.id === "popular") {
      return this.getBrowseSection(metadata, SORT_POPULAR, "featuredCarouselItem");
    }
    if (section.id === "genres") {
      return this.getGenresSection();
    }
    return this.getBrowseSection(metadata, SORT_LATEST, "simpleCarouselItem");
  }

  private async getBrowseSection(
    metadata: Metadata | undefined,
    sort: string,
    itemType: "featuredCarouselItem" | "simpleCarouselItem",
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const meta = metadata as RinkoComicsMetadata | undefined;
    const page = meta?.page ?? 1;
    const url = `${this.comicsUrl(page)}?sort=${encodeURIComponent(sort)}`;
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const items: DiscoverSectionItem[] = [];
    const seen = new Set<string>();
    this.parseComicCards($).forEach((entry) => {
      if (seen.has(entry.mangaId)) return;
      seen.add(entry.mangaId);
      items.push({
        type: itemType,
        mangaId: entry.mangaId,
        imageUrl: entry.imageUrl,
        title: entry.title,
        metadata: undefined,
      });
    });

    const hasNextPage = $("nav[aria-label=Pages] a.next").length > 0;
    return {
      items,
      metadata: hasNextPage ? { page: page + 1 } : undefined,
    };
  }

  private async getGenresSection(): Promise<
    PagedResults<DiscoverSectionItem>
  > {
    const $ = await this.fetchCheerio({
      url: `${this.comicsUrl(1)}`,
      method: "GET",
    });

    const items: DiscoverSectionItem[] = [];
    const seen = new Set<string>();
    $("#cwBrowse input[name='genres[]']").each((_, element) => {
      const input = $(element);
      const slug = (input.attr("value") || "").trim();
      const name = input.next().text().trim();
      if (!slug || !name || seen.has(slug)) return;
      seen.add(slug);
      items.push({
        type: "genresCarouselItem",
        name,
        searchQuery: {
          title: "",
          metadata: { genre: slug },
        },
        metadata: { genre: slug },
      });
    });

    return { items, metadata: undefined };
  }

  // ----------------------------------------------------------------
  // Search
  // ----------------------------------------------------------------

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const meta = metadata as RinkoComicsMetadata | undefined;
    const page = meta?.page ?? 1;
    const titleQuery = (query.title || "").trim();

    const queryMeta = query.metadata as RinkoComicsMetadata | undefined;
    const genre = meta?.genre ?? queryMeta?.genre;
    const sort = meta?.sort ?? queryMeta?.sort;
    const status = meta?.status ?? queryMeta?.status;

    const params: string[] = [];
    if (titleQuery) params.push(`q=${encodeURIComponent(titleQuery)}`);
    if (sort) params.push(`sort=${encodeURIComponent(sort)}`);
    if (status) params.push(`status=${encodeURIComponent(status)}`);
    if (genre) params.push(`genres[]=${encodeURIComponent(genre)}`);

    const qs = params.length > 0 ? `?${params.join("&")}` : "";
    const url = `${this.comicsUrl(page)}${qs}`;
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const results: SearchResultItem[] = [];
    this.parseComicCards($).forEach((entry) => {
      results.push({
        mangaId: entry.mangaId,
        imageUrl: entry.imageUrl,
        title: entry.title,
        subtitle: undefined,
        metadata: undefined,
      });
    });

    const hasNextPage = $("nav[aria-label=Pages] a.next").length > 0;
    const nextMeta: RinkoComicsMetadata | undefined = hasNextPage
      ? {
          page: page + 1,
          ...(genre ? { genre } : {}),
          ...(sort ? { sort } : {}),
          ...(status ? { status } : {}),
        }
      : undefined;
    return {
      items: results,
      metadata: nextMeta as Metadata | undefined,
    };
  }

  private parseComicCards(
    $: CheerioAPI,
  ): { mangaId: string; imageUrl: string; title: string }[] {
    const entries: { mangaId: string; imageUrl: string; title: string }[] = [];
    $("#cwBrowse ul > li > a").each((_, element) => {
      const card = $(element);
      const href = (card.attr("href") || "").trim();
      if (!href) return;
      const mangaId = this.parsePath(href);
      if (!mangaId) return;
      const title = card.find("> span").eq(1).text().trim();
      if (!title) return;
      const imageUrl = this.largestImage(card.find("img").first());
      entries.push({ mangaId, imageUrl, title });
    });
    return entries;
  }

  // ----------------------------------------------------------------
  // Manga details
  // ----------------------------------------------------------------

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const url = this.mangaUrl(mangaId);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const title =
      $("main h1").first().text().trim() || this.safeDecode(mangaId);

    const thumbnailUrl =
      this.largestImage($("main aside img").first()) ||
      this.absoluteUrl(
        $("meta[property=og:image]").first().attr("content") || "",
      );

    const statusText = this.info($, "Status") || "";
    const typeText = this.info($, "Type") || "";

    const genres: string[] = [];
    if (typeText) genres.push(typeText);
    $("main a[href*='/comics_genres/']").each((_, el) => {
      const text = $(el).text().trim();
      if (text && !genres.includes(text)) genres.push(text);
    });

    const altTitles: string[] = [];
    $("main p").each((_, el) => {
      const p = $(el);
      const label = p.find("> span").first().text().trim();
      if (!label.includes("Also known as")) return;
      const ownText = p
        .clone()
        .children()
        .remove()
        .end()
        .text()
        .trim();
      if (!ownText) return;
      for (const alt of ownText.split(" · ")) {
        const trimmed = alt.trim();
        if (trimmed && !altTitles.includes(trimmed)) altTitles.push(trimmed);
      }
    });

    const synopsis = $("#cwSynopsis").first().text().trim();

    const tagGroups: TagSection[] = [];
    if (genres.length > 0) {
      tagGroups.push({
        id: "genres",
        title: "Genres",
        tags: genres.map((g) => ({
          id: g.toLowerCase().replace(/\s+/g, "-"),
          title: g,
        })),
      });
    }

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: title,
        secondaryTitles: altTitles,
        thumbnailUrl,
        synopsis,
        contentRating: ContentRating.EVERYONE,
        status: this.parseStatus(statusText),
        tagGroups,
        shareUrl: url,
      },
    };
  }

  // ----------------------------------------------------------------
  // Chapters
  // ----------------------------------------------------------------

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const url = this.mangaUrl(sourceManga.mangaId);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const chapters = new Map<string, Chapter>();
    const addAll = (items: Chapter[]) => {
      for (const chapter of items) {
        if (!chapters.has(chapter.chapterId)) {
          chapters.set(chapter.chapterId, chapter);
        }
      }
    };

    addAll(
      this.parseChapterElements($, $("#cwChapters a.chapter-item"), sourceManga),
    );

    const moreButton = $("#cwMoreChapters").first();
    if (moreButton.length > 0) {
      const comicId = (moreButton.attr("data-comic-id") || "").trim();
      const pageSize = parseInt(moreButton.attr("data-offset") || "", 10);
      const total = parseInt(this.info($, "Chapters") || "", 10);
      const nonceScript =
        $("script#comicworld-loadmore-js-extra").first().html() || "";
      const nonce = nonceScript.match(NONCE_REGEX)?.[1] || "";

      if (comicId && nonce && !isNaN(pageSize) && pageSize > 0 && !isNaN(total)) {
        for (let offset = pageSize; offset < total; offset += pageSize) {
          const items = await this.fetchMoreChapters(
            url,
            comicId,
            offset,
            nonce,
            sourceManga,
          );
          if (items.length === 0) break;
          addAll(items);
        }
      }
    }

    const list = Array.from(chapters.values());
    return list.map((chapter, index) => ({
      ...chapter,
      chapNum: chapter.chapNum || list.length - index,
    }));
  }

  private parseChapterElements(
    $: CheerioAPI,
    elements: Cheerio<AnyNode>,
    sourceManga: SourceManga,
  ): Chapter[] {
    const chapters: Chapter[] = [];
    elements.each((_, element) => {
      const el = $(element);
      const locked = el.attr("data-reason") !== undefined;
      const rawUrl = (
        locked ? el.attr("data-permalink") : el.attr("href")
      )?.trim();
      if (!rawUrl) return;

      const rawName = el.find("> span > span").eq(0).text().trim();
      const dateRaw = el.find("> span > span").eq(1).text().trim();
      const dateText = dateRaw.split(" · ")[0].trim();

      let chapterId = this.parsePath(rawUrl);
      let name = rawName;
      if (locked) {
        name = `${LOCK_PREFIX}${rawName}`;
        chapterId += LOCK_SUFFIX;
      }

      chapters.push({
        chapterId,
        sourceManga,
        title: name,
        volume: 0,
        chapNum: this.parseChapterNumber(rawName),
        publishDate: this.parseDate(dateText),
        langCode: "🇬🇧",
      });
    });
    return chapters;
  }

  private async fetchMoreChapters(
    mangaUrl: string,
    comicId: string,
    offset: number,
    nonce: string,
    sourceManga: SourceManga,
  ): Promise<Chapter[]> {
    const body = [
      "action=load_more_chapters",
      `nonce=${encodeURIComponent(nonce)}`,
      `comic_id=${encodeURIComponent(comicId)}`,
      `offset=${offset}`,
      "order=desc",
      "ui=v2",
    ].join("&");

    const [response, data] = await Application.scheduleRequest({
      url: `${BASE_URL}${AJAX_PATH}`,
      method: "POST",
      headers: {
        referer: mangaUrl,
        "content-type": "application/x-www-form-urlencoded",
        "x-requested-with": "XMLHttpRequest",
      },
      body,
    });
    if (response.status < 200 || response.status >= 300) return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(Application.arrayBufferToUTF8String(data));
    } catch {
      return [];
    }

    const html = (parsed as { data?: { html?: string } })?.data?.html ?? "";
    if (!html) return [];

    const dom = htmlparser2.parseDocument(html);
    const $ = cheerio.load(dom);
    return this.parseChapterElements($, $("a.chapter-item"), sourceManga);
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    if (chapter.chapterId.includes(LOCK_SUFFIX)) {
      throw new Error(
        "This chapter is locked. Use WebView to purchase it.",
      );
    }

    const url = this.chapterUrl(chapter.chapterId);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const payload = $("script#cwPages").first().html()?.trim();
    if (!payload) {
      throw new Error("Chapter is locked or unavailable.");
    }

    const pages = this.decodePages(payload);
    if (pages.length === 0) {
      throw new Error("Chapter is locked or unavailable.");
    }

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages,
    };
  }

  private decodePages(payload: string): string[] {
    const raw = this.decodeBase64(payload);
    if (raw.length <= 16) return [];

    const out = new Uint8Array(raw.length - 16);
    for (let i = 0; i < out.length; i++) {
      out[i] = (raw[i + 16] ^ raw[i % 16]) & 0xff;
    }
    const json = Application.arrayBufferToUTF8String(out.buffer);
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      .map((u) => this.absoluteUrl(u));
  }

  private decodeBase64(input: string): Uint8Array {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const clean = input.replace(/[\r\n\t ]+/g, "").replace(/=+$/, "");
    const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
    let outIdx = 0;
    for (let i = 0; i < clean.length; i += 4) {
      const a = chars.indexOf(clean[i]);
      const b = i + 1 < clean.length ? chars.indexOf(clean[i + 1]) : -1;
      const c = i + 2 < clean.length ? chars.indexOf(clean[i + 2]) : -1;
      const d = i + 3 < clean.length ? chars.indexOf(clean[i + 3]) : -1;
      if (a < 0 || b < 0) break;
      out[outIdx++] = (a << 2) | (b >> 4);
      if (c >= 0) out[outIdx++] = ((b & 0x0f) << 4) | (c >> 2);
      if (d >= 0) out[outIdx++] = ((c & 0x03) << 6) | d;
    }
    return out.subarray(0, outIdx);
  }

  getMangaShareUrl(mangaId: string): string {
    return this.mangaUrl(mangaId);
  }

  // ----------------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------------

  private info($: CheerioAPI, label: string): string | undefined {
    let result: string | undefined;
    $("main dt").each((_, el) => {
      if (result !== undefined) return;
      if ($(el).text().trim() === label) {
        const val = $(el).next("dd").text().trim();
        if (val) result = val;
      }
    });
    return result;
  }

  private largestImage(img: Cheerio<AnyNode>): string {
    const srcset = (img.attr("srcset") || "").trim();
    if (srcset) {
      let bestUrl = "";
      let bestWidth = -1;
      for (const candidate of srcset.split(", ")) {
        const parts = candidate.trim().split(/\s+/);
        if (parts.length === 0 || !parts[0]) continue;
        const wToken = parts[parts.length - 1];
        const width = wToken.endsWith("w")
          ? parseInt(wToken.slice(0, -1), 10) || 0
          : 0;
        if (width > bestWidth) {
          bestWidth = width;
          bestUrl = parts[0];
        }
      }
      if (bestUrl) return this.absoluteUrl(bestUrl);
    }
    const src =
      img.attr("data-src") ||
      img.attr("data-lazy-src") ||
      img.attr("src") ||
      "";
    return this.absoluteUrl(src);
  }

  private comicsUrl(page: number): string {
    if (page <= 1) return `${BASE_URL}/comic/`;
    return `${BASE_URL}/comic/page/${page}/`;
  }

  private mangaUrl(mangaId: string): string {
    const slug = this.safeDecode(mangaId);
    if (slug.startsWith("http")) return slug;
    return `${BASE_URL}/${slug.replace(/^\/+/, "")}`;
  }

  private chapterUrl(chapterId: string): string {
    const cleaned = chapterId.replace(LOCK_SUFFIX, "");
    const slug = this.safeDecode(cleaned);
    if (slug.startsWith("http")) return slug;
    return `${BASE_URL}/${slug.replace(/^\/+/, "")}`;
  }

  private parsePath(href: string): string {
    const cleaned = href.replace(/[?#].*$/, "").replace(/\/+$/, "");
    const slug = cleaned.startsWith("http")
      ? cleaned.replace(/^https?:\/\/[^/]+\//, "")
      : cleaned.replace(/^\/+/, "");
    return this.toSafeId(slug);
  }

  private toSafeId(slug: string): string {
    return slug.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g, (c) => {
      const enc = encodeURIComponent(c);
      if (enc !== c) return enc;
      return "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
    });
  }

  private safeDecode(id: string): string {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }

  private parseChapterNumber(name: string): number {
    const m = name.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  }

  private parseDate(date: string): Date {
    const trimmed = (date || "").trim();
    if (!trimmed) return new Date(0);
    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed)) return new Date(parsed);
    return new Date(0);
  }

  private absoluteUrl(src: string): string {
    const s = (src || "").trim();
    if (!s) return "";
    if (s.startsWith("http")) return s;
    if (s.startsWith("//")) return `https:${s}`;
    return s.startsWith("/") ? `${BASE_URL}${s}` : `${BASE_URL}/${s}`;
  }

  private parseStatus(status: string): string {
    const s = (status || "").trim().toLowerCase();
    if (s === "ongoing") return "Ongoing";
    if (s === "completed") return "Completed";
    if (s === "dropped") return "Cancelled";
    return "Unknown";
  }

  // ----------------------------------------------------------------
  // Cloudflare + fetch
  // ----------------------------------------------------------------

  async cloudflareBypassCompleted(
    _request: Request,
    cookies: Cookie[],
    _localStorage: Record<string, string>,
  ): Promise<void> {
    for (const cookie of this.cookieStorageInterceptor.cookies) {
      this.cookieStorageInterceptor.deleteCookie(cookie);
    }
    for (const cookie of cookies) {
      if (cookie.expires && cookie.expires.getTime() <= Date.now()) continue;
      this.cookieStorageInterceptor.setCookie(cookie);
    }
  }

  async fetchCheerio(request: Request): Promise<CheerioAPI> {
    const [response, data] = await Application.scheduleRequest(request);
    if (response.status === 404) {
      throw new Error("Content not found");
    }
    const htmlStr = Application.arrayBufferToUTF8String(data);
    const dom = htmlparser2.parseDocument(htmlStr);
    return cheerio.load(dom);
  }
}

export const RinkoComics = new RinkoComicsExtension();
