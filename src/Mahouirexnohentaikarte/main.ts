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
import type { CheerioAPI } from "cheerio";
import * as htmlparser2 from "htmlparser2";

/*
 * Upstream #20358 moved Mahouirexnohentaikarte off Madara to a standalone
 * single-title site: the home page IS the manga page (details + the whole
 * chapter list), and chapter pages hold plain <img src="/storage/manga/chapter-*">.
 * Verified live while porting (39 chapters).
 *
 * Stored ids: the Madara port kept the series slug and `chapter-N`, exactly the
 * new URL segments (`/manga/mahoui-rex-no-hentai-karte/chapter-N`), so
 * libraries carry over.
 */

const BASE_URL = "https://mahouirexnohentaikarte.com";
const SERIES_SLUG = "mahoui-rex-no-hentai-karte";
const TITLE = "Mahoui Rex no Hentai Karte";

class MahouiInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    request.headers = {
      ...request.headers,
      "user-agent": await Application.getDefaultUserAgent(),
      "accept-language": "en-US,en;q=0.9",
      referer: `${BASE_URL}/`,
      accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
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
        headers: { "user-agent": await Application.getDefaultUserAgent() },
      });
    }
    return data;
  }
}

type Impl = Extension &
  SearchResultsProviding &
  MangaProviding &
  ChapterProviding &
  CloudflareBypassRequestProviding &
  DiscoverSectionProviding;

class MahouiExtension implements Impl {
  requestManager = new MahouiInterceptor("main");
  cookieStorageInterceptor = new CookieStorageInterceptor({ storage: "stateManager" });
  globalRateLimiter = new BasicRateLimiter("rateLimiter", {
    numberOfRequests: 3,
    bufferInterval: 1,
    ignoreImages: true,
  });

  async initialise(): Promise<void> {
    this.requestManager.registerInterceptor();
    this.cookieStorageInterceptor.registerInterceptor();
    this.globalRateLimiter.registerInterceptor();
  }

  // ---------------------------------------------------------------- discover

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [{ id: "popular", title: "Popular", type: DiscoverSectionType.featured }];
  }

  async getDiscoverSectionItems(
    _section: DiscoverSection,
    _metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    return {
      items: [
        {
          type: "featuredCarouselItem",
          mangaId: SERIES_SLUG,
          imageUrl: `${BASE_URL}/storage/manga/cover.webp`,
          title: TITLE,
          metadata: undefined,
        },
      ],
      metadata: undefined,
    };
  }

  async getSearchResults(
    query: SearchQuery<Metadata>,
    _metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const q = (query.title || "").trim().toLowerCase();
    const hit = !q || TITLE.toLowerCase().includes(q);
    return {
      items: hit
        ? [
            {
              mangaId: SERIES_SLUG,
              imageUrl: `${BASE_URL}/storage/manga/cover.webp`,
              title: TITLE,
              subtitle: undefined,
              metadata: undefined,
            },
          ]
        : [],
      metadata: undefined,
    };
  }

  // ---------------------------------------------------------------- details

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const $ = await this.fetchCheerio(`${BASE_URL}/`);
    const info = (label: string): string | undefined => {
      let value: string | undefined;
      $("dl div").each((_, el) => {
        const row = $(el);
        // cheerio has no :containsOwn; compare the <dt> text directly.
        if (row.children("dt").first().text().trim().toLowerCase() === label.toLowerCase()) {
          value = row.children("dd").first().text().trim();
        }
      });
      return value || undefined;
    };

    const genres = $("h1 ~ ul li")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);
    const tagGroups: TagSection[] = genres.length
      ? [
          {
            id: "genres",
            title: "Genres",
            tags: genres.map((g) => ({ id: g.toLowerCase().replace(/\s+/g, "-"), title: g })),
          },
        ]
      : [];

    const alt = $("h1 + p").first().text().trim();
    const synopsis = [$(".synopsis").first().text().trim(), alt ? `Alternative titles: ${alt}` : ""]
      .filter(Boolean)
      .join("\n\n");

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: $("h1").first().text().trim() || TITLE,
        secondaryTitles: alt ? alt.split(",").map((s) => s.trim()).filter(Boolean) : [],
        thumbnailUrl: this.abs($("picture img").first().attr("src") ?? "/storage/manga/cover.webp"),
        author: info("Author"),
        synopsis,
        contentRating: ContentRating.MATURE,
        status: this.parseStatus(info("Status")),
        tagGroups,
        shareUrl: BASE_URL,
      },
    };
  }

  // ---------------------------------------------------------------- chapters

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const $ = await this.fetchCheerio(`${BASE_URL}/`);
    const chapters: Chapter[] = [];
    $("#chapters ol > li > a").each((_, el) => {
      const a = $(el);
      const href = a.attr("href") ?? "";
      const slug = href.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "";
      if (!slug) return;
      const name =
        a.attr("title")?.trim() ||
        a.find("span span").first().text().trim() ||
        slug.replace(/-/g, " ");
      const num = parseFloat(slug.match(/chapter-(\d+(?:-\d+)?)/i)?.[1]?.replace("-", ".") ?? "");
      chapters.push({
        chapterId: slug,
        sourceManga,
        title: name,
        volume: 0,
        chapNum: Number.isFinite(num) ? num : (parseFloat(name.match(/\d+(?:\.\d+)?/)?.[0] ?? "") || 0),
        publishDate: this.parseDate(a.find("time").first().attr("datetime")),
        langCode: "🇬🇧",
      });
    });
    return chapters;
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const slug = this.safeDecode(chapter.chapterId).replace(/^\/+|\/+$/g, "").split("/").pop() ?? "";
    const $ = await this.fetchCheerio(`${BASE_URL}/manga/${SERIES_SLUG}/${slug}`);
    const pages = $("img[src*='/storage/manga/chapter-']")
      .map((_, el) => this.abs($(el).attr("src") ?? ""))
      .get()
      .filter(Boolean);
    if (pages.length === 0) throw new Error("No pages found for this chapter.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  async getMangaShareUrl(_mangaId: string): Promise<string> {
    return BASE_URL;
  }

  // ---------------------------------------------------------------- helpers

  private async fetchCheerio(url: string): Promise<CheerioAPI> {
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status === 404) throw new Error("Content not found");
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Mahouirexnohentaikarte returned HTTP ${response.status}`);
    }
    return cheerio.load(htmlparser2.parseDocument(Application.arrayBufferToUTF8String(data)));
  }

  private abs(src: string): string {
    if (!src) return "";
    if (/^https?:/.test(src)) return src;
    return src.startsWith("//") ? `https:${src}` : `${BASE_URL}${src.startsWith("/") ? "" : "/"}${src}`;
  }

  private parseStatus(status?: string): string {
    switch ((status ?? "").toLowerCase()) {
      case "on going":
      case "ongoing":
        return "Ongoing";
      case "completed":
        return "Completed";
      case "hiatus":
        return "Hiatus";
      default:
        return "Unknown";
    }
  }

  private parseDate(v?: string): Date {
    const t = v ? Date.parse(v) : NaN;
    return isNaN(t) ? new Date(0) : new Date(t);
  }

  private safeDecode(id: string): string {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }

  async cloudflareBypassCompleted(
    _request: Request,
    cookies: Cookie[],
    _localStorage: Record<string, string>,
  ): Promise<void> {
    for (const c of this.cookieStorageInterceptor.cookies) this.cookieStorageInterceptor.deleteCookie(c);
    for (const c of cookies) {
      if (c.expires && c.expires.getTime() <= Date.now()) continue;
      this.cookieStorageInterceptor.setCookie(c);
    }
  }
}

export const Mahouirexnohentaikarte = new MahouiExtension();
