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

/*
 * Upstream #20136 rewrote Milftoon for the site's Vue SPA redesign. Every page
 * embeds its data as `window.__INITIAL_ROUTE_DATA__={ key, data }` in the HTML.
 * Verified live while porting:
 *   /ranking/hottest?page=N     list  -> data.items[], page, pageSize, total
 *   /manga_list/all?page=N      list
 *   /search_result?q=&page=N    list
 *   /comics/{slug}              detail -> data.comic, data.chapter, data.pages[]
 *   /comics/{slug}/{chapter}    pages  -> data.pages[{ src }]
 *
 * Stored ids: the Madara port kept the bare series slug and the chapter slug,
 * which are exactly the new site's path segments, so libraries carry over.
 * A comic on the new site is a single "issue" chapter plus a `next` pointer.
 */

const BASE_URL = "https://milftoon.xxx";
const CDN_URL = "https://fdc1.azhentai.com/";
// Safety cap on the `next` chain so a cyclic site cannot loop forever.
const MAX_ISSUES = 60;

interface ComicItem {
  slug: string;
  title: string;
  coverPath?: string | null;
  author?: string | null;
}

interface ListData {
  items?: ComicItem[];
  page?: number;
  pageSize?: number;
  total?: number;
}

interface ChapterRef {
  slug?: string | null;
  name?: string;
  position?: number;
  publishedAt?: string | null;
}

interface DetailData {
  comic: { slug: string; title: string; coverPath?: string | null };
  chapter?: ChapterRef | null;
  pages?: { src: string }[];
  next?: { slug?: string | null; name?: string } | null;
}

class MilftoonInterceptor extends PaperbackInterceptor {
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

class MilftoonExtension implements Impl {
  requestManager = new MilftoonInterceptor("main");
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
    return [
      { id: "popular", title: "Popular", type: DiscoverSectionType.featured },
      { id: "latest", title: "Latest Updates", type: DiscoverSectionType.simpleCarousel },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const popular = section.id === "popular";
    const path = popular ? "/ranking/hottest" : "/manga_list/all";
    const data = await this.fetchRoute<ListData>(`${BASE_URL}${path}?page=${page}`);
    return {
      items: (data.items ?? []).map((c) => ({
        type: popular ? "featuredCarouselItem" : "simpleCarouselItem",
        mangaId: this.toSafeId(c.slug),
        imageUrl: this.coverUrl(c.coverPath),
        title: c.title,
        metadata: undefined,
      })),
      metadata: this.hasNext(data) ? { page: page + 1 } : undefined,
    };
  }

  // ---------------------------------------------------------------- search

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const q = (query.title || "").trim();
    const url = q
      ? `${BASE_URL}/search_result?q=${encodeURIComponent(q)}&page=${page}`
      : `${BASE_URL}/manga_list/all?page=${page}`;
    const data = await this.fetchRoute<ListData>(url);
    return {
      items: (data.items ?? []).map((c) => ({
        mangaId: this.toSafeId(c.slug),
        imageUrl: this.coverUrl(c.coverPath),
        title: c.title,
        subtitle: c.author ?? undefined,
        metadata: undefined,
      })),
      metadata: this.hasNext(data) ? { page: page + 1 } : undefined,
    };
  }

  // ---------------------------------------------------------------- details

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const slug = this.slugOf(mangaId);
    const html = await this.fetchHtml(`${BASE_URL}/comics/${slug}`);
    const data = this.parseRouteData<DetailData>(html);
    const description =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ?? "";

    const tagGroups: TagSection[] = [];
    return {
      mangaId,
      mangaInfo: {
        primaryTitle: data.comic.title,
        secondaryTitles: [],
        thumbnailUrl: this.coverUrl(data.comic.coverPath),
        synopsis: this.decodeEntities(description),
        contentRating: ContentRating.MATURE,
        status: "Completed",
        tagGroups,
        shareUrl: `${BASE_URL}/comics/${slug}`,
      },
    };
  }

  // ---------------------------------------------------------------- chapters

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = this.slugOf(sourceManga.mangaId);
    const chapters: Chapter[] = [];
    const seen = new Set<string>();

    // Upstream #20136 lists only the first issue. A comic can have many (the
    // catalog's `chapterCount`), each linked from the previous one by
    // `data.next`, so walk that chain. Verified live: `2d-2` has 10 issues.
    let url = `${BASE_URL}/comics/${slug}`;
    for (let i = 0; i < MAX_ISSUES; i++) {
      const data = this.parseRouteData<DetailData>(await this.fetchHtml(url));
      const ch = data.chapter;
      if (!ch) break;
      const chapterSlug = ch.slug ?? "";
      const key = chapterSlug || slug;
      if (seen.has(key)) break;
      seen.add(key);
      chapters.push({
        // `<series>/<chapter>`; an old bare-slug id still maps to the first issue.
        chapterId: this.toSafeId(chapterSlug ? `${slug}/${chapterSlug}` : slug),
        sourceManga,
        title: ch.name?.trim() || `Chapter ${ch.position ?? i + 1}`,
        volume: 0,
        chapNum: ch.position ?? i + 1,
        publishDate: this.parseDate(ch.publishedAt),
        langCode: "🇬🇧",
      });
      const next = data.next?.slug;
      if (!next) break;
      url = `${BASE_URL}/comics/${slug}/${next}`;
    }
    return chapters.sort((a, b) => b.chapNum - a.chapNum);
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const path = this.safeDecode(chapter.chapterId).replace(/^\/+|\/+$/g, "");
    // A bare series slug (old single-chapter ids) is the comic page itself.
    const url = `${BASE_URL}/comics/${path}`;
    const data = this.parseRouteData<DetailData>(await this.fetchHtml(url));
    const pages = (data.pages ?? []).map((p) => p.src).filter(Boolean);
    if (pages.length === 0) throw new Error("No pages found for this chapter.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  async getMangaShareUrl(mangaId: string): Promise<string> {
    return `${BASE_URL}/comics/${this.slugOf(mangaId)}`;
  }

  // ---------------------------------------------------------------- helpers

  private async fetchHtml(url: string): Promise<string> {
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status === 404) throw new Error("Content not found");
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Milftoon returned HTTP ${response.status}`);
    }
    return Application.arrayBufferToUTF8String(data);
  }

  private async fetchRoute<T>(url: string): Promise<T> {
    return this.parseRouteData<T>(await this.fetchHtml(url));
  }

  /** Reads the balanced JSON object after `window.__INITIAL_ROUTE_DATA__=`. */
  private parseRouteData<T>(html: string): T {
    const marker = html.indexOf("window.__INITIAL_ROUTE_DATA__=");
    const start = marker >= 0 ? html.indexOf("{", marker) : -1;
    if (start < 0) throw new Error("Route data not found");
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < html.length; i++) {
      const c = html[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        return (JSON.parse(html.slice(start, i + 1)) as { data: T }).data;
      }
    }
    throw new Error("Route data not found");
  }

  private hasNext(d: ListData): boolean {
    return (d.page ?? 1) * (d.pageSize ?? 24) < (d.total ?? 0);
  }

  private slugOf(mangaId: string): string {
    return this.safeDecode(mangaId).replace(/^\/+|\/+$/g, "").split("/").pop() ?? "";
  }

  private coverUrl(path?: string | null): string {
    if (!path) return "";
    return /^https?:/.test(path) ? path : `${CDN_URL}${path.replace(/^\/+/, "")}`;
  }

  private decodeEntities(s: string): string {
    return s
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'");
  }

  private parseDate(v?: string | null): Date {
    const t = v ? Date.parse(v) : NaN;
    return isNaN(t) ? new Date(0) : new Date(t);
  }

  private toSafeId(slug: string): string {
    return slug.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g, (c) => {
      const enc = encodeURIComponent(c);
      return enc !== c ? enc : "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
    });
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

export const Milftoon = new MilftoonExtension();
