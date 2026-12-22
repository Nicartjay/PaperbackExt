import {
  AdvancedSearchForm,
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
import { MangaHereSearchForm, MangaHereSearchMeta } from "./forms";

const BASE_URL = "https://www.mangahere.cc";
const MOBILE_URL = "https://m.mangahere.cc";
const UNAVAILABLE_IMAGE = "images/war.jpg";
const UNAVAILABLE_MESSAGE =
  "This chapter's images are not available on Mangahere";
const CHAPTER_ID_REGEX = /chapterid\s*=\s*(\d+)/;
const IMAGE_COUNT_REGEX = /imagecount\s*=\s*(\d+)/;
const GUID_KEY_REGEX = /guidkey\s*=([^;]+);/;
const KEY_CHAR_REGEX = /["']([^"']*)["']/g;
const STRIP_IMAGE_REGEX = /["'](\/\/[^"']+)["']/g;
const IMAGE_HOST_REGEX = /var pix="([^"]+)"/;
const IMAGE_PATH_REGEX = /var pvalue=\["([^"]+)"/;

interface MangaHereMetadata {
  page?: number;
}

class MangaHereInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    const isMobile = request.url.startsWith(MOBILE_URL);
    const requestOrigin = isMobile ? MOBILE_URL : BASE_URL;
    request.headers = {
      ...request.headers,
      referer: request.headers?.referer ?? `${requestOrigin}/`,
      origin: request.headers?.origin ?? requestOrigin,
      "user-agent": await Application.getDefaultUserAgent(),
      accept:
        request.headers?.accept ??
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "accept-language": "en-US,en;q=0.5",
    };
    // Age gate cookie for adult content.
    request.cookies = { ...request.cookies, isAdult: "1" };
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

type MangaHereImplementation = Extension &
  SearchResultsProviding &
  MangaProviding &
  ChapterProviding &
  CloudflareBypassRequestProviding &
  DiscoverSectionProviding;

export class MangaHereExtension implements MangaHereImplementation {
  requestManager = new MangaHereInterceptor("main");
  cookieStorageInterceptor = new CookieStorageInterceptor({
    storage: "stateManager",
  });
  globalRateLimiter = new BasicRateLimiter("rateLimiter", {
    numberOfRequests: 1,
    bufferInterval: 2,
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
        title: "Popular",
        type: DiscoverSectionType.featured,
      },
      {
        id: "latest",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      },
    ];
  }

  async getAdvancedSearchForm(
    query: SearchQuery<Metadata>,
  ): Promise<AdvancedSearchForm> {
    const meta = query.metadata as
      | { searchMeta?: MangaHereSearchMeta }
      | undefined;
    return new MangaHereSearchForm(meta?.searchMeta);
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const meta = metadata as MangaHereMetadata | undefined;
    const page = meta?.page ?? 1;

    const url =
      section.id === "latest"
        ? `${BASE_URL}/directory/${page}.htm?latest`
        : `${BASE_URL}/directory/${page}.htm`;
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const items: DiscoverSectionItem[] = [];
    $(".manga-list-1-list li").each((_, element) => {
      const el = $(element);
      const link = el.find("a").first();
      const href = link.attr("href") || "";
      const title = (link.attr("title") || link.text()).trim();
      if (!href || !title) return;
      const imageUrl = this.absoluteUrl(
        el.find("img.manga-list-1-cover").first().attr("src") || "",
      );
      items.push({
        type:
          section.id === "latest"
            ? "simpleCarouselItem"
            : "featuredCarouselItem",
        mangaId: this.parsePath(href),
        imageUrl,
        title,
        metadata: undefined,
      });
    });

    const hasNextPage = $("div.pager-list-left a:last-child").length > 0;
    return { items, metadata: hasNextPage ? { page: page + 1 } : undefined };
  }

  // ----------------------------------------------------------------
  // Search
  // ----------------------------------------------------------------

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const meta = metadata as MangaHereMetadata | undefined;
    const page = meta?.page ?? 1;
    const titleQuery = (query.title || "").trim();
    const searchMeta = (
      query.metadata as { searchMeta?: MangaHereSearchMeta } | undefined
    )?.searchMeta;

    // Pasting a mangahere.cc / m.mangahere.cc manga URL jumps straight to it.
    const mangaPath = this.mangaPathFromQuery(titleQuery);
    if (mangaPath) {
      try {
        const sourceManga = await this.getMangaDetails(mangaPath);
        return {
          items: [
            {
              mangaId: sourceManga.mangaId,
              imageUrl: sourceManga.mangaInfo.thumbnailUrl,
              title: sourceManga.mangaInfo.primaryTitle,
              subtitle: undefined,
              metadata: undefined,
            },
          ],
          metadata: undefined,
        };
      } catch {
        return { items: [], metadata: undefined };
      }
    }

    const url = this.buildSearchUrl(titleQuery, searchMeta, page);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const results: SearchResultItem[] = [];
    $(".manga-list-4-list > li").each((_, element) => {
      const el = $(element);
      const link = el.find(".manga-list-4-item-title > a").first();
      const href = link.attr("href") || "";
      const title = (link.attr("title") || link.text()).trim();
      if (!href || !title) return;
      const imageUrl = this.absoluteUrl(
        el.find("img.manga-list-4-cover").first().attr("src") || "",
      );
      results.push({
        mangaId: this.parsePath(href),
        imageUrl,
        title,
        subtitle: undefined,
        metadata: undefined,
      });
    });

    const hasNextPage = $("div.pager-list-left a:last-child").length > 0;
    return {
      items: results,
      metadata: hasNextPage ? { page: page + 1 } : undefined,
    };
  }

  private buildSearchUrl(
    titleQuery: string,
    searchMeta: MangaHereSearchMeta | undefined,
    page: number,
  ): string {
    let url = `${BASE_URL}/search?page=${page}&title=${encodeURIComponent(
      titleQuery,
    )}&stype=1`;

    if (searchMeta) {
      const type = searchMeta.type?.[0];
      if (type) url += `&type=${type}`;
      const completion = searchMeta.completion?.[0];
      if (completion) url += `&st=${completion}`;
      const rating = searchMeta.rating?.[0];
      if (rating) url += `&rating_method=gt&rating=${rating}`;
      const include = searchMeta.includeGenres ?? [];
      if (include.length > 0) url += `&genres=${include.join(",")}`;
      const exclude = searchMeta.excludeGenres ?? [];
      if (exclude.length > 0) url += `&nogenres=${exclude.join(",")}`;
      if (searchMeta.artist)
        url += `&artist_method=cw&artist=${encodeURIComponent(
          searchMeta.artist,
        )}`;
      if (searchMeta.author)
        url += `&author_method=cw&author=${encodeURIComponent(
          searchMeta.author,
        )}`;
      if (searchMeta.year)
        url += `&released_method=eq&released=${encodeURIComponent(
          searchMeta.year,
        )}`;
    }

    return url;
  }

  // ----------------------------------------------------------------
  // Manga details
  // ----------------------------------------------------------------

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const url = this.mangaUrl(mangaId);
    const $ = await this.fetchCheerio({ url, method: "GET" });

    const info = $(".detail-info-right").first();
    const title =
      info.find(".detail-info-right-title-font").first().text().trim() ||
      $(".detail-info-right-title-font").first().text().trim() ||
      this.safeDecode(mangaId);
    const thumbnailUrl = this.absoluteUrl(
      $("img.detail-info-cover-img").first().attr("src") || "",
    );
    const scoreRaw = parseFloat(
      info.find(".item-score").first().text().trim() || "0",
    );
    const baseSynopsis = info.find(".fullcontent").first().text().trim();
    const synopsis =
      !isNaN(scoreRaw) && scoreRaw > 0
        ? [`Rating: ${scoreRaw}/5`, baseSynopsis].filter(Boolean).join("\n\n")
        : baseSynopsis;
    const author = info
      .find(".detail-info-right-say > a")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((a) => a.length > 0)
      .join(", ");
    const statusText = info
      .find(".detail-info-right-title-tip")
      .first()
      .text()
      .trim();

    const genres = info
      .find(".detail-info-right-tag-list > a")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((g) => g.length > 0);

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
        secondaryTitles: [],
        thumbnailUrl,
        author: author || undefined,
        synopsis,
        contentRating: ContentRating.MATURE,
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

    const chapters: Chapter[] = [];
    $("ul.detail-main-list > li").each((_, element) => {
      const el = $(element);
      const link = el.find("a").first();
      const href = link.attr("href") || "";
      if (!href) return;
      const name = link.find("p.title3").first().text().trim();
      const dateText = link.find("p.title2").first().text().trim();

      chapters.push({
        chapterId: this.parsePath(href),
        sourceManga,
        title: name,
        volume: 0,
        chapNum: this.parseChapterNumber(name),
        publishDate: this.parseChapterDate(dateText),
        langCode: "🇬🇧",
      });
    });

    return chapters;
  }

  // The mobile reader serves the whole chapter at once and keeps series taken
  // down on the desktop site, but carries no adult series — fall back to the
  // desktop reader on 404 or redirect away from /roll_manga/.
  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const mobileUrl = this.mobileChapterUrl(chapter.chapterId);
    const [response, data] = await Application.scheduleRequest({
      url: mobileUrl,
      method: "GET",
    });

    const finalUrl = response.url || mobileUrl;
    const redirectedAway = !finalUrl.includes("/roll_manga/");
    if (response.status === 404 || redirectedAway) {
      const pages = await this.getDesktopPages(chapter);
      return {
        id: chapter.chapterId,
        mangaId: chapter.sourceManga.mangaId,
        pages,
      };
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const html = Application.arrayBufferToUTF8String(data);
    const $ = cheerio.load(htmlparser2.parseDocument(html));
    const pages: string[] = [];
    $("img[data-original]").each((_, el) => {
      const src = $(el).attr("data-original") || "";
      if (src) pages.push(this.absoluteUrl(src));
    });

    if (pages.length === 0) {
      throw new Error("No images found on the mobile reader page");
    }

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages,
    };
  }

  getMangaShareUrl(mangaId: string): string {
    return this.mangaUrl(mangaId);
  }

  // ----------------------------------------------------------------
  // Desktop reader fallback (Dean-Edwards unpack + chapterfun.ashx)
  // ----------------------------------------------------------------

  private async getDesktopPages(chapter: Chapter): Promise<string[]> {
    const url = this.chapterUrl(chapter.chapterId);
    const [response, data] = await Application.scheduleRequest({
      url,
      method: "GET",
    });
    if (response.status === 404) {
      throw new Error("Content not found");
    }
    const html = Application.arrayBufferToUTF8String(data);
    const finalUrl = response.url || url;
    const $ = cheerio.load(htmlparser2.parseDocument(html));

    const packed = this.findPackedScript($);
    if (!packed) {
      throw new Error(UNAVAILABLE_MESSAGE);
    }
    const script = this.unpack(packed);

    // Long strip chapters list their images inline in the unpacked script.
    if (script.includes("newImgs")) {
      const newImgsSlice = script
        .slice(script.indexOf("newImgs"))
        .split("]")[0];
      const stripPages = [...newImgsSlice.matchAll(STRIP_IMAGE_REGEX)].map(
        (m) => `https:${m[1]}`,
      );
      if (stripPages.length > 0) {
        return this.dropLastIfBroken(stripPages);
      }
    }

    const pages = await this.fetchPagesByKey(script, html, finalUrl);
    return this.dropLastIfBroken(pages);
  }

  private findPackedScript($: CheerioAPI): string | undefined {
    let found: string | undefined;
    $("script").each((_, el) => {
      if (found) return;
      const text = $(el).html() || "";
      if (text.includes("function(p,a,c,k,e,d)")) {
        found = text.replace(/^\s*eval/, "");
      }
    });
    return found;
  }

  // Dean-Edwards p,a,c,k,e,d unpacker (pure, deterministic, no eval).
  private unpack(packed: string): string {
    const argsMatch = packed.match(
      /\}\s*\(\s*'([\s\S]*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'([\s\S]*?)'\s*\.split\(\s*'\|'\s*\)/,
    );
    if (!argsMatch) return packed;

    let payload = argsMatch[1];
    const radix = parseInt(argsMatch[2], 10);
    const count = parseInt(argsMatch[3], 10);
    const keywords = argsMatch[4].split("|");

    payload = payload
      .replace(/\\\\/g, "\\")
      .replace(/\\'/g, "'")
      .replace(/\\n/g, "\n");

    const encode = (n: number): string => {
      const prefix = n < radix ? "" : encode(Math.floor(n / radix));
      const rem = n % radix;
      const ch = rem > 35 ? String.fromCharCode(rem + 29) : rem.toString(36);
      return prefix + ch;
    };

    for (let i = count - 1; i >= 0; i--) {
      const word = keywords[i];
      if (word) {
        const token = encode(i);
        payload = payload.replace(
          new RegExp("\\b" + this.escapeRegex(token) + "\\b", "g"),
          word,
        );
      }
    }

    return payload;
  }

  private escapeRegex(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  private async fetchPagesByKey(
    unpackedScript: string,
    html: string,
    chapterUrl: string,
  ): Promise<string[]> {
    const guidMatch = unpackedScript.match(GUID_KEY_REGEX);
    const cidMatch = html.match(CHAPTER_ID_REGEX);
    const countMatch = html.match(IMAGE_COUNT_REGEX);
    if (!guidMatch || !cidMatch || !countMatch) {
      throw new Error(UNAVAILABLE_MESSAGE);
    }

    const secretKey = [...guidMatch[1].matchAll(KEY_CHAR_REGEX)]
      .map((m) => m[1])
      .join("");
    const chapterId = cidMatch[1];
    const pageCount = parseInt(countMatch[1], 10);
    if (!pageCount || pageCount <= 0) {
      throw new Error(UNAVAILABLE_MESSAGE);
    }

    const pageBase = chapterUrl.substring(0, chapterUrl.lastIndexOf("/"));
    const pages: string[] = [];

    for (let i = 1; i <= pageCount; i++) {
      const ashx = `${pageBase}/chapterfun.ashx?cid=${chapterId}&page=${i}&key=${encodeURIComponent(secretKey)}`;
      const [resp, respData] = await Application.scheduleRequest({
        url: ashx,
        method: "GET",
        headers: {
          referer: chapterUrl,
          accept: "*/*",
          "x-requested-with": "XMLHttpRequest",
        },
      });
      if (resp.status < 200 || resp.status >= 300) {
        throw new Error(`HTTP error ${resp.status}`);
      }
      const responseText = Application.arrayBufferToUTF8String(respData).trim();
      if (!responseText) {
        throw new Error("Empty image response, try again later");
      }

      const deobf = this.unpack(responseText.replace(/^\s*eval/, ""));
      const hostMatch = deobf.match(IMAGE_HOST_REGEX);
      const pathMatch = deobf.match(IMAGE_PATH_REGEX);
      if (!hostMatch || !pathMatch) {
        throw new Error(UNAVAILABLE_MESSAGE);
      }
      if (pathMatch[1] === UNAVAILABLE_IMAGE) {
        throw new Error(UNAVAILABLE_MESSAGE);
      }
      pages.push(`https:${hostMatch[1]}${pathMatch[1]}`);
    }

    return pages;
  }

  // Working image names count up (t001, t002, ...); drop the last page when it
  // breaks that sequence mod 100.
  private dropLastIfBroken(pages: string[]): string[] {
    if (pages.length < 2) return pages;
    const nums = pages.slice(-2).map((p) => {
      const file = p.split("?")[0].split("/").pop() ?? "";
      const stem = file.replace(/\.[^.]+$/, "");
      const tail = stem.slice(-2);
      return /^\d+$/.test(tail) ? parseInt(tail, 10) : NaN;
    });
    if (Number.isNaN(nums[0]) || Number.isNaN(nums[1])) {
      return pages.slice(0, -1);
    }
    const diff = (((nums[1] - nums[0]) % 100) + 100) % 100;
    return diff === 1 ? pages : pages.slice(0, -1);
  }

  // ----------------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------------

  private mobileChapterUrl(chapterId: string): string {
    const cleaned = this.safeDecode(chapterId)
      .replace(/^https?:\/\/[^/]+\//, "")
      .replace(/^\/+/, "")
      .replace(/^manga\//, "")
      .replace(/\/+$/, "");
    const rollSlug = cleaned.includes(".htm")
      ? cleaned.replace(/\/[^/]+$/, "")
      : cleaned;
    return `${MOBILE_URL}/roll_manga/${rollSlug}/`;
  }

  private mangaPathFromQuery(query: string): string | undefined {
    const trimmed = query.trim();
    if (!trimmed) return undefined;
    try {
      const u = new URL(trimmed);
      const host = u.host.toLowerCase();
      if (host !== "mangahere.cc" && !host.endsWith(".mangahere.cc")) {
        return undefined;
      }
      const segments = u.pathname.split("/").filter((s) => s.length > 0);
      if (segments.length < 2 || segments[0] !== "manga" || !segments[1]) {
        return undefined;
      }
      return this.parsePath(`/manga/${segments[1]}`);
    } catch {
      return undefined;
    }
  }

  private mangaUrl(mangaId: string): string {
    const slug = this.safeDecode(mangaId);
    if (slug.startsWith("http")) return slug;
    return `${BASE_URL}/${slug.replace(/^\/+/, "")}`;
  }

  private chapterUrl(chapterId: string): string {
    const slug = this.safeDecode(chapterId);
    if (slug.startsWith("http")) return slug;
    return `${BASE_URL}/${slug.replace(/^\/+/, "")}`;
  }

  private parsePath(href: string): string {
    const decoded = this.safeDecode(href);
    const cleaned = decoded.replace(/#.*$/, "").replace(/\/+$/, "");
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
    const match = name.match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : -1;
  }

  private absoluteUrl(src: string): string {
    let s = (src || "").trim();
    if (!s) return "";
    if (s.startsWith("//")) return `https:${s}`;
    if (s.startsWith("http")) return s;
    return s.startsWith("/") ? `${BASE_URL}${s}` : `${BASE_URL}/${s}`;
  }

  private parseStatus(status: string): string {
    const s = (status || "").toLowerCase();
    if (s.includes("ongoing")) return "Ongoing";
    if (s.includes("completed")) return "Completed";
    return "Unknown";
  }

  private parseChapterDate(dateText: string | undefined): Date {
    if (!dateText) return new Date(0);
    const text = dateText.trim();
    const lower = text.toLowerCase();
    const now = new Date();

    if (lower.includes("today") || lower.includes(" ago")) {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }
    if (lower.includes("yesterday")) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      d.setDate(d.getDate() - 1);
      return d;
    }
    // Format "MMM dd,yyyy"
    const parsed = new Date(text.replace(",", ", "));
    return isNaN(parsed.getTime()) ? new Date(0) : parsed;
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

export const MangaHere = new MangaHereExtension();
