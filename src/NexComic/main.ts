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
import { findRscObject } from "../utils/nextjs-rsc/flight";
import { NexComicSearchForm, NexComicSearchMeta } from "./forms";

/*
 * Upstream #20435 moved NexComic off MangaThemesia to a new Next.js-style site.
 * Verified live while porting:
 *   GET /api/local/series                 -> { data: [series] }   (whole catalog)
 *   GET /api/local/popular?limit=100&period=all -> { data: [{ slug, views }] }
 *   GET /series/{slug}.rsc                -> flight payload carrying { series[], chapters[] }
 *   GET /series/{slug}/{chapter-slug}.rsc -> flight payload carrying { pages[] }
 *
 * The old MangaThemesia port stored the bare slug for series, so existing
 * library entries keep resolving. Chapter ids are `<series>/<chapter-slug>`;
 * old `<slug>-chapter-N` ids are mapped by chapter number.
 */

const BASE_URL = "https://nexcomic.com";

interface AssetDto {
  url: string;
}

interface SeriesDto {
  slug: string;
  title: string;
  type?: string | null;
  status?: string | null;
  description?: string | null;
  alternativeTitles?: string[];
  genres?: string[];
  tags?: string[];
  authors?: string[];
  artists?: string[];
  avatar?: AssetDto | null;
}

interface ChapterDto {
  id: string;
  seriesSlug: string;
  chapterNumber: number;
  title?: string | null;
  locked?: boolean;
  publishedAt?: number | null;
}

interface PageDto {
  pageNumber: number;
  url: string;
}

class NexComicInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    const isApi = request.url.includes("/api/");
    request.headers = {
      ...request.headers,
      "user-agent": await Application.getDefaultUserAgent(),
      "accept-language": "en-US,en;q=0.5",
      referer: `${BASE_URL}/`,
      ...(isApi ? { accept: "application/json" } : {}),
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

class NexComicExtension implements Impl {
  requestManager = new NexComicInterceptor("main");
  cookieStorageInterceptor = new CookieStorageInterceptor({ storage: "stateManager" });
  globalRateLimiter = new BasicRateLimiter("rateLimiter", {
    numberOfRequests: 3,
    bufferInterval: 1,
    ignoreImages: true,
  });

  private seriesCache: SeriesDto[] | undefined;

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
    _metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const popular = section.id === "popular";
    const all = await this.allSeries();
    const list = popular ? await this.sortByViews(all) : all;
    return {
      items: list.map((s) => ({
        type: popular ? "featuredCarouselItem" : "simpleCarouselItem",
        mangaId: this.toSafeId(s.slug),
        imageUrl: this.avatarUrl(s),
        title: s.title,
        metadata: undefined,
      })),
      metadata: undefined,
    };
  }

  // ---------------------------------------------------------------- search

  async getAdvancedSearchForm(query: SearchQuery<Metadata>): Promise<AdvancedSearchForm> {
    const meta = query.metadata as { searchMeta?: NexComicSearchMeta } | undefined;
    let genres: { id: string; title: string }[] = [];
    try {
      genres = [...new Set((await this.allSeries()).flatMap((s) => s.genres ?? []))]
        .sort()
        .map((g) => ({ id: g, title: g }));
    } catch {
      genres = [];
    }
    return new NexComicSearchForm(genres, meta?.searchMeta);
  }

  async getSearchResults(
    query: SearchQuery<Metadata>,
    _metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const meta = (query.metadata as { searchMeta?: NexComicSearchMeta } | undefined)?.searchMeta;
    const text = (query.title || "").trim().toLowerCase();
    const types = meta?.types ?? [];
    const statuses = meta?.statuses ?? [];
    const genres = meta?.genres ?? [];

    let list = (await this.allSeries()).filter(
      (s) =>
        (!text || [s.title, ...(s.alternativeTitles ?? [])].some((t) => t.toLowerCase().includes(text))) &&
        (types.length === 0 || (s.type != null && types.includes(s.type))) &&
        (statuses.length === 0 || (s.status != null && statuses.includes(s.status))) &&
        genres.every((g) => (s.genres ?? []).includes(g)),
    );
    if ((meta?.sort?.[0] ?? "viewed") === "viewed") list = await this.sortByViews(list);

    return {
      items: list.map((s) => ({
        mangaId: this.toSafeId(s.slug),
        imageUrl: this.avatarUrl(s),
        title: s.title,
        subtitle: undefined,
        metadata: undefined,
      })),
      metadata: undefined,
    };
  }

  // ---------------------------------------------------------------- details

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const slug = this.slugOf(mangaId);
    const { series } = await this.catalog(slug);
    const s = series.find((x) => x.slug === slug);
    if (!s) throw new Error("Content not found");

    const genres = [...new Set([...(s.type ? [s.type] : []), ...(s.genres ?? []), ...(s.tags ?? [])])];
    const tagGroups: TagSection[] = genres.length
      ? [
          {
            id: "genres",
            title: "Genres",
            tags: genres.map((g) => ({ id: g.toLowerCase().replace(/\s+/g, "-"), title: g })),
          },
        ]
      : [];
    const alt = (s.alternativeTitles ?? []).filter((t) => t !== s.title);
    const synopsis = [s.description?.trim() ?? "", alt.length ? `Alternative Titles:\n${alt.join("\n")}` : ""]
      .filter(Boolean)
      .join("\n\n");

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: s.title,
        secondaryTitles: alt,
        thumbnailUrl: this.avatarUrl(s),
        author: (s.authors ?? []).join(", ") || undefined,
        artist: (s.artists ?? []).join(", ") || undefined,
        synopsis,
        contentRating: ContentRating.MATURE,
        status: this.parseStatus(s.status),
        tagGroups,
        shareUrl: `${BASE_URL}/series/${slug}`,
      },
    };
  }

  // ---------------------------------------------------------------- chapters

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = this.slugOf(sourceManga.mangaId);
    const { chapters } = await this.catalog(slug);
    return chapters
      .filter((c) => c.seriesSlug === slug && !c.locked)
      .map((c) => {
        const num = String(c.chapterNumber);
        const title = c.title?.trim();
        return {
          chapterId: this.toSafeId(`${slug}/${c.id.substring(c.id.indexOf(":") + 1)}`),
          sourceManga,
          title: `Chapter ${num}${title ? ` - ${title}` : ""}`,
          volume: 0,
          chapNum: c.chapterNumber,
          publishDate: c.publishedAt ? new Date(c.publishedAt) : new Date(0),
          langCode: "🇬🇧",
        };
      })
      .sort((a, b) => b.chapNum - a.chapNum);
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const slug = this.slugOf(chapter.sourceManga.mangaId);
    let chapterSlug = this.safeDecode(chapter.chapterId).split("/").pop() ?? "";

    // MangaThemesia-era ids were `<series>-chapter-<n>` (or just that tail);
    // the new site's slug is `chapter-<n>`.
    const n = chapterSlug.match(/chapter-([0-9]+(?:[.-][0-9]+)?)$/i)?.[1]?.replace("-", ".");
    if (n) chapterSlug = `chapter-${n}`;

    const body = await this.fetchText(`${BASE_URL}/series/${slug}/${chapterSlug}.rsc`);
    const found = findRscObject(
      body,
      (o) => "chapterNumber" in o && Array.isArray(o["pages"]) && (o["pages"] as unknown[]).length > 0,
    );
    const pages = ((found?.["pages"] as PageDto[] | undefined) ?? [])
      .slice()
      .sort((a, b) => a.pageNumber - b.pageNumber)
      .map((p) => (/^https?:/.test(p.url) ? p.url : `${BASE_URL}${p.url}`));
    if (pages.length === 0) throw new Error("No pages found for this chapter.");

    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  async getMangaShareUrl(mangaId: string): Promise<string> {
    return `${BASE_URL}/series/${this.slugOf(mangaId)}`;
  }

  // ---------------------------------------------------------------- helpers

  /** The series page's flight payload carries the whole site catalog, chapters included. */
  private async catalog(slug: string): Promise<{ series: SeriesDto[]; chapters: ChapterDto[] }> {
    const body = await this.fetchText(`${BASE_URL}/series/${slug}.rsc`);
    const found = findRscObject(body, (o) => Array.isArray(o["series"]) && Array.isArray(o["chapters"]));
    if (!found) throw new Error("Content not found");
    return {
      series: found["series"] as SeriesDto[],
      chapters: found["chapters"] as ChapterDto[],
    };
  }

  private async allSeries(): Promise<SeriesDto[]> {
    if (this.seriesCache) return this.seriesCache;
    const text = await this.fetchText(`${BASE_URL}/api/local/series`);
    this.seriesCache = (JSON.parse(text) as { data: SeriesDto[] }).data ?? [];
    return this.seriesCache;
  }

  private async sortByViews(list: SeriesDto[]): Promise<SeriesDto[]> {
    try {
      const text = await this.fetchText(`${BASE_URL}/api/local/popular?limit=100&period=all`);
      const rank = new Map(
        ((JSON.parse(text) as { data: { slug: string }[] }).data ?? []).map((e, i) => [e.slug, i]),
      );
      return list
        .slice()
        .sort((a, b) => (rank.get(a.slug) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.slug) ?? Number.MAX_SAFE_INTEGER));
    } catch {
      return list;
    }
  }

  private async fetchText(url: string): Promise<string> {
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status === 404) throw new Error("Content not found");
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`NexComic returned HTTP ${response.status}`);
    }
    return Application.arrayBufferToUTF8String(data);
  }

  /** Old MangaThemesia urls were `/manga/<slug>/`; keep only the slug. */
  private slugOf(mangaId: string): string {
    return this.safeDecode(mangaId).replace(/^\/+|\/+$/g, "").split("/").pop() ?? "";
  }

  private avatarUrl(s: SeriesDto): string {
    const url = s.avatar?.url;
    if (!url) return "";
    return /^https?:/.test(url) ? url : `${BASE_URL}${url}`;
  }

  private parseStatus(status?: string | null): string {
    switch ((status ?? "").toLowerCase()) {
      case "ongoing":
        return "Ongoing";
      case "completed":
        return "Completed";
      case "hiatus":
        return "Hiatus";
      case "cancelled":
      case "dropped":
        return "Cancelled";
      default:
        return "Unknown";
    }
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

export const NexComic = new NexComicExtension();
