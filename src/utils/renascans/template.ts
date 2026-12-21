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
  Form,
  MangaProviding,
  Metadata,
  PagedResults,
  PaperbackInterceptor,
  Request,
  Response,
  SearchQuery,
  SearchResultItem,
  SearchResultsProviding,
  SettingsFormProviding,
  SourceManga,
  TagSection,
} from "@paperback/types";
import { RenascansSearchForm, RenascansSearchMeta } from "./forms";
import { getShowLocked, RenascansSettingsForm } from "./settings";

/*
 * Upstream #20701 rewrote Renascans: the site left the Iken theme for its own
 * REST API. Verified live while porting:
 *   GET /api/v1/manga?limit=&offset=&sort=&q=&genres=   -> [MangaDto] + X-Total-Count
 *   GET /api/v1/manga/{slug}                            -> details + chapters[]
 *   GET /api/v1/chapters/{id}                           -> { content: [signed relative paths] }
 *   GET /api/v1/genres                                  -> [{ title, count }]
 *
 * Stored ids: the Iken port kept `slug#postId` for series and
 * `/series/<slug>/<chapter-slug>#<id>` for chapters. The slug is still the
 * key, so old series ids resolve; old chapter ids are mapped by chapter number.
 */

const PAGE_SIZE = 24;

interface MangaDto {
  title: string;
  slug: string;
  cover?: string | null;
}

interface ChapterDto {
  id: number;
  title?: string | null;
  chapter_number: number;
  is_locked: boolean;
  created_at?: string | null;
}

interface MangaDetailsDto extends MangaDto {
  description?: string | null;
  author?: string | null;
  artist?: string | null;
  status?: string | null;
  type?: string | null;
  genres?: string[];
  alt_titles?: string | null;
  release_year?: number | null;
  chapters: ChapterDto[];
}

interface PagesDto {
  content?: string[];
}

class RenascansInterceptor extends PaperbackInterceptor {
  constructor(id: string, private readonly baseUrl: string) {
    super(id);
  }

  override async interceptRequest(request: Request): Promise<Request> {
    const isApi = request.url.startsWith(`${this.baseUrl}/api/`);
    request.headers = {
      ...request.headers,
      referer: `${this.baseUrl}/`,
      "user-agent": await Application.getDefaultUserAgent(),
      "accept-language": "en-US,en;q=0.5",
      accept: isApi
        ? "application/json"
        : "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      ...(isApi ? { origin: this.baseUrl } : {}),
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
  SettingsFormProviding &
  DiscoverSectionProviding;

export class RenascansExtension implements Impl {
  private readonly apiUrl: string;
  requestManager: RenascansInterceptor;

  constructor(private readonly baseUrl: string) {
    this.apiUrl = `${baseUrl}/api/v1`;
    this.requestManager = new RenascansInterceptor("main", baseUrl);
  }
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

  async getSettingsForm(): Promise<Form> {
    return new RenascansSettingsForm();
  }

  // ---------------------------------------------------------------- discover

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      { id: "popular", title: "Popular", type: DiscoverSectionType.featured },
      { id: "newest", title: "Latest Updates", type: DiscoverSectionType.simpleCarousel },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const popular = section.id === "popular";
    const { list, hasNext } = await this.fetchList({
      page,
      sort: popular ? "popular" : "newest",
    });
    return {
      items: list.map((m) => ({
        type: popular ? "featuredCarouselItem" : "simpleCarouselItem",
        mangaId: this.toSafeId(m.slug),
        imageUrl: this.coverUrl(m.cover),
        title: m.title,
        metadata: undefined,
      })),
      metadata: hasNext ? { page: page + 1 } : undefined,
    };
  }

  // ---------------------------------------------------------------- search

  private genreOptions: { id: string; title: string }[] | undefined;

  async getAdvancedSearchForm(query: SearchQuery<Metadata>): Promise<AdvancedSearchForm> {
    const meta = query.metadata as { searchMeta?: RenascansSearchMeta } | undefined;
    if (!this.genreOptions) {
      try {
        const genres = await this.fetchJson<{ title: string }[]>(`${this.apiUrl}/genres`);
        this.genreOptions = (Array.isArray(genres) ? genres : []).map((g) => ({
          id: g.title,
          title: g.title,
        }));
      } catch {
        this.genreOptions = [];
      }
    }
    return new RenascansSearchForm(this.genreOptions, meta?.searchMeta);
  }

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const meta = (query.metadata as { searchMeta?: RenascansSearchMeta } | undefined)
      ?.searchMeta;
    const { list, hasNext } = await this.fetchList({
      page,
      q: (query.title || "").trim(),
      sort: meta?.sort?.[0] ?? "popular",
      genres: meta?.genres ?? [],
    });
    return {
      items: list.map((m) => ({
        mangaId: this.toSafeId(m.slug),
        imageUrl: this.coverUrl(m.cover),
        title: m.title,
        subtitle: undefined,
        metadata: undefined,
      })),
      metadata: hasNext ? { page: page + 1 } : undefined,
    };
  }

  // ---------------------------------------------------------------- details

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const slug = this.slugOf(mangaId);
    const d = await this.fetchJson<MangaDetailsDto>(`${this.apiUrl}/manga/${slug}`);

    const genres = [
      ...(d.type ? [d.type.charAt(0).toUpperCase() + d.type.slice(1)] : []),
      ...(d.genres ?? []),
    ].filter((g) => g && g.trim());
    const tagGroups: TagSection[] = genres.length
      ? [
          {
            id: "genres",
            title: "Genres",
            tags: genres.map((g) => ({ id: g.toLowerCase().replace(/\s+/g, "-"), title: g })),
          },
        ]
      : [];

    const synopsis: string[] = [];
    if (d.release_year) synopsis.push(`**Released:** ${d.release_year}`);
    const body = this.htmlToText(d.description ?? "");
    if (body) synopsis.push(body);
    const alt = (d.alt_titles ?? "").trim();
    if (alt) synopsis.push(`**Alternative Titles:** ${alt}`);

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: d.title,
        secondaryTitles: alt ? [alt] : [],
        thumbnailUrl: this.coverUrl(d.cover),
        author: d.author?.trim() || undefined,
        artist: d.artist?.trim() || undefined,
        synopsis: synopsis.join("\n\n"),
        contentRating: ContentRating.EVERYONE,
        status: this.parseStatus(d.status),
        tagGroups,
        shareUrl: `${this.baseUrl}/manga/${slug}`,
      },
    };
  }

  // ---------------------------------------------------------------- chapters

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = this.slugOf(sourceManga.mangaId);
    const d = await this.fetchJson<MangaDetailsDto>(`${this.apiUrl}/manga/${slug}`);
    const showLocked = getShowLocked();
    return (d.chapters ?? [])
      .filter((c) => showLocked || !c.is_locked)
      .sort((a, b) => b.chapter_number - a.chapter_number)
      .map((c) => {
        const num = this.formatNumber(c.chapter_number);
        const title = c.title?.trim();
        let name = `Chapter ${num}`;
        if (title && title !== `Chapter ${num}`) name += `: ${title}`;
        return {
          chapterId: this.toSafeId(`manga/${slug}/chapter-${num}#${c.id}`),
          sourceManga,
          title: c.is_locked ? `🔒 ${name}` : name,
          volume: 0,
          chapNum: c.chapter_number,
          publishDate: this.parseDate(c.created_at),
          langCode: "🇬🇧",
        };
      });
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    if (chapter.title?.startsWith("🔒 ")) {
      throw new Error("This chapter needs to be unlocked on the source website.");
    }
    const decoded = this.safeDecode(chapter.chapterId);
    const slug = this.slugOf(chapter.sourceManga.mangaId);
    let id: string | undefined;
    // New ids are `manga/<slug>/chapter-<n>#<apiId>`; the Iken port stored
    // `/series/<slug>/<chapter-slug>#<ikenId>`, whose numeric id means
    // nothing here, so map those by chapter number instead.
    if (/^manga\//.test(decoded)) id = decoded.split("#")[1];
    if (!id) {
      const wanted = decoded.match(/chapter-([0-9]+(?:[.-][0-9]+)?)/i)?.[1]?.replace("-", ".");
      const d = await this.fetchJson<MangaDetailsDto>(`${this.apiUrl}/manga/${slug}`);
      const hit = (d.chapters ?? []).find((c) => String(c.chapter_number) === wanted);
      id = hit && !hit.is_locked ? String(hit.id) : undefined;
    }
    if (!id || !/^\d+$/.test(id)) throw new Error("Refresh the chapter list");

    const res = await this.fetchJson<PagesDto>(`${this.apiUrl}/chapters/${id}`, {
      referer: `${this.baseUrl}/${decoded.split("#")[0].replace(/^\/?(series|manga)\//, "manga/")}`,
    });
    const paths = res.content ?? [];
    if (paths.length === 0) {
      throw new Error("No pages found. Open the source website to check whether this chapter is available.");
    }
    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages: paths.map((p) => this.uploadUrl(p)),
    };
  }

  async getMangaShareUrl(mangaId: string): Promise<string> {
    return `${this.baseUrl}/manga/${this.slugOf(mangaId)}`;
  }

  // ---------------------------------------------------------------- helpers

  private async fetchList(opts: {
    page: number;
    sort?: string;
    q?: string;
    genres?: string[];
  }): Promise<{ list: MangaDto[]; hasNext: boolean }> {
    const offset = (opts.page - 1) * PAGE_SIZE;
    const p: string[] = [`limit=${PAGE_SIZE}`, `offset=${offset}`];
    if (opts.sort) p.push(`sort=${encodeURIComponent(opts.sort)}`);
    if (opts.q) p.push(`q=${encodeURIComponent(opts.q)}`);
    if (opts.genres && opts.genres.length) {
      p.push(`genres=${encodeURIComponent(opts.genres.join(","))}`);
    }
    const url = `${this.apiUrl}/manga?${p.join("&")}`;
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    this.assertOk(response.status);
    const list = JSON.parse(Application.arrayBufferToUTF8String(data)) as MangaDto[];
    const total = Number(
      response.headers?.["x-total-count"] ?? response.headers?.["X-Total-Count"] ?? NaN,
    );
    const hasNext = Number.isFinite(total)
      ? offset + list.length < total
      : list.length >= PAGE_SIZE;
    return { list: Array.isArray(list) ? list : [], hasNext };
  }

  private async fetchJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
    const [response, data] = await Application.scheduleRequest({
      url,
      method: "GET",
      headers,
    });
    this.assertOk(response.status);
    return JSON.parse(Application.arrayBufferToUTF8String(data)) as T;
  }

  private assertOk(status: number): void {
    if (status === 404) throw new Error("Content not found");
    if (status < 200 || status >= 300) {
      throw new Error(`Renascans returned HTTP ${status}`);
    }
  }

  /** Accepts the bare slug and the Iken port's `slug#postId`. */
  private slugOf(mangaId: string): string {
    return this.safeDecode(mangaId).replace(/^\/+|\/+$/g, "").split("#")[0].split("/").pop() ?? "";
  }

  /** Site paths are used as-is when absolute, otherwise live under /uploads/. */
  private uploadUrl(path: string): string {
    if (/^https?:\/\//.test(path)) return path;
    return `${this.baseUrl}${path.startsWith("/") ? path : `/uploads/${path}`}`;
  }

  /** Covers come as an images.weserv.nl proxy URL around the storage host. */
  private coverUrl(cover?: string | null): string {
    if (!cover) return "";
    const url = this.uploadUrl(cover);
    const m = url.match(/^https?:\/\/images\.weserv\.nl\/\?(?:[^#]*&)?url=([^&#]+)/);
    if (!m) return url;
    const origin = decodeURIComponent(m[1]);
    return /^https?:\/\//.test(origin) ? origin : `https://${origin}`;
  }

  private htmlToText(html: string): string {
    return html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#0?39;/g, "'")
      .trim();
  }

  private formatNumber(n: number): string {
    return String(n);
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
