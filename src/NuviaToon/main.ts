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
import { getHideLocked, NuviaToonSettingsForm } from "./settings";

const BASE_URL = "https://nuviatoon.org";
const API_URL = `${BASE_URL}/api`;
const PER_PAGE = 18;

// Upstream #20726 / #20701-era rewrite: the site replaced `/nuvia-api/series`
// with `/api/comics` (camelCase, `{ data, meta: { page, totalPages } }`).
interface GenreDto {
  name?: string;
}

interface ChapterDto {
  id?: string;
  title?: string | null;
  number?: number | null;
  publishedAt?: string | null;
  priceCoins?: number;
}

interface ComicDto {
  slug?: string;
  title?: string;
  type?: string | null;
  coverUrl?: string | null;
  coverThumbUrl?: string | null;
  description?: string | null;
  author?: string | null;
  artist?: string | null;
  seriesStatus?: string | null;
  genres?: GenreDto[] | null;
  chapters?: ChapterDto[] | null;
  altTitles?: string[] | null;
  ratingAvg?: number | null;
  ratingCount?: number;
}

interface Meta {
  page?: number;
  totalPages?: number;
}

interface PaginatedResponse {
  data?: ComicDto[];
  meta?: Meta;
}

interface PageDto {
  index?: number;
  url?: string;
}

class NuviaToonInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    const isApi = request.url.startsWith(`${BASE_URL}/api/`);
    request.headers = {
      ...request.headers,
      "user-agent": await Application.getDefaultUserAgent(),
      "accept-language": "en-US,en;q=0.5",
      ...(isApi
        ? {
            referer: `${BASE_URL}/`,
            origin: BASE_URL,
            accept: "application/json",
          }
        : {
            // Page images are presigned R2 URLs on a different host.
            accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            referer: `${BASE_URL}/`,
          }),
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

type NuviaToonImplementation = Extension &
  SearchResultsProviding &
  MangaProviding &
  ChapterProviding &
  CloudflareBypassRequestProviding &
  DiscoverSectionProviding &
  SettingsFormProviding;

class NuviaToonExtension implements NuviaToonImplementation {
  requestManager = new NuviaToonInterceptor("main");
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

  async getSettingsForm(): Promise<Form> {
    return new NuviaToonSettingsForm();
  }

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      {
        id: "popular",
        title: "Popular",
        type: DiscoverSectionType.featured,
      },
      {
        id: "newest",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const page = (metadata as { page?: number })?.page ?? 1;
    const url = `${API_URL}/comics?page=${page}&pageSize=${PER_PAGE}&sort=${section.id}`;
    const response = await this.fetchJson<PaginatedResponse>(url);
    const list = response.data ?? [];

    const items: DiscoverSectionItem[] = [];
    for (const series of list) {
      const parsed = this.itemFromDto(series);
      if (!parsed) continue;
      items.push({
        type:
          section.id === "popular"
            ? "featuredCarouselItem"
            : "simpleCarouselItem",
        mangaId: parsed.mangaId,
        imageUrl: parsed.imageUrl,
        title: parsed.title,
        metadata: undefined,
      });
    }

    return {
      items,
      metadata: this.hasNextPage(response.meta)
        ? { page: page + 1 }
        : undefined,
    };
  }

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const page = (metadata as { page?: number })?.page ?? 1;
    const titleQuery = (query.title || "").trim();

    let url = `${API_URL}/comics?page=${page}&pageSize=${PER_PAGE}`;
    if (titleQuery) url += `&q=${encodeURIComponent(titleQuery)}`;
    url += `&sort=popular`;

    const response = await this.fetchJson<PaginatedResponse>(url);
    const list = response.data ?? [];

    const items: SearchResultItem[] = [];
    for (const series of list) {
      const parsed = this.itemFromDto(series);
      if (!parsed) continue;
      items.push({
        mangaId: parsed.mangaId,
        title: parsed.title,
        imageUrl: parsed.imageUrl,
        metadata: undefined,
      });
    }

    return {
      items,
      metadata: this.hasNextPage(response.meta)
        ? { page: page + 1 }
        : undefined,
    };
  }

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const slug = this.safeDecode(mangaId);
    const detail = await this.fetchJson<{ data?: ComicDto }>(
      `${API_URL}/comics/${encodeURIComponent(slug)}`,
    );
    const series = detail.data ?? {};

    const genreNames = [
      ...(series.type ? [series.type.toLowerCase()] : []),
      ...(series.genres ?? []).map((g) => g.name ?? ""),
    ]
      .filter((g) => g.length > 0)
      .map((g) => g.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "));
    const tagGroups: TagSection[] =
      genreNames.length > 0
        ? [
            {
              id: "genres",
              title: "Genres",
              tags: genreNames.map((g) => ({
                id: g.toLowerCase().replace(/\s+/g, "-"),
                title: g,
              })),
            },
          ]
        : [];

    const synopsisParts: string[] = [];
    if ((series.ratingCount ?? 0) > 0 && typeof series.ratingAvg === "number") {
      synopsisParts.push(
        `Rating: ${series.ratingAvg.toFixed(1).replace(/\.0$/, "")}/5 (${series.ratingCount} ratings)`,
      );
    }
    if (series.description) synopsisParts.push(series.description);
    const alts = (series.altTitles ?? []).filter((a) => a);
    if (alts.length > 0) {
      synopsisParts.push(`Associated Name(s):\n${alts.map((a) => `- ${a}`).join("\n")}`);
    }

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: series.title ?? slug,
        secondaryTitles: alts,
        thumbnailUrl: series.coverUrl ?? series.coverThumbUrl ?? "",
        author: series.author ?? undefined,
        artist: series.artist ?? undefined,
        synopsis: synopsisParts.join("\n\n"),
        contentRating: ContentRating.EVERYONE,
        status: this.parseStatus(series.seriesStatus),
        tagGroups,
        shareUrl: `${BASE_URL}/comics/${slug}`,
      },
    };
  }

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = this.safeDecode(sourceManga.mangaId);
    const detail = await this.fetchJson<{ data?: ComicDto }>(
      `${API_URL}/comics/${encodeURIComponent(slug)}`,
    );
    const hideLocked = getHideLocked();

    const result: Chapter[] = [];
    for (const chap of detail.data?.chapters ?? []) {
      if (!chap.id) continue;
      const locked = (chap.priceCoins ?? 0) > 0;
      if (locked && hideLocked) continue;
      const numberString =
        chap.number != null ? String(chap.number).replace(/\.0$/, "") : "";
      const base = chap.title?.trim() || `Chapter ${numberString}`.trim();
      result.push({
        // Same id shape as the pre-rewrite port, so libraries carry over.
        chapterId: `${slug}/chapter/${numberString}?id=${chap.id}`,
        sourceManga,
        title: locked ? `🔒 ${base}` : base,
        volume: 0,
        chapNum: chap.number ?? -1,
        publishDate: this.parseDate(chap.publishedAt),
        langCode: "🇬🇧",
      });
    }
    return result;
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const decoded = this.safeDecode(chapter.chapterId);
    const id = decoded.split("id=")[1] ?? "";
    const [response, data] = await Application.scheduleRequest({
      url: `${API_URL}/comic-chapters/${id}/content`,
      method: "GET",
    });
    if (response.status === 402) {
      throw new Error("This chapter costs coins. Log in via WebView and unlock it on the site to read.");
    }
    if (response.status >= 400) {
      throw new Error(`Could not load chapter pages (HTTP ${response.status})`);
    }
    const json = JSON.parse(Application.arrayBufferToUTF8String(data)) as {
      data?: { pages?: PageDto[] };
    };
    const pages = (json.data?.pages ?? [])
      .filter((p): p is PageDto & { url: string } => !!p.url)
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((p) => p.url);

    return {
      id: chapter.chapterId,
      mangaId: chapter.sourceManga.mangaId,
      pages,
    };
  }

  getMangaShareUrl(mangaId: string): string {
    return `${BASE_URL}/comics/${this.safeDecode(mangaId)}`;
  }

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

  // ---- helpers ----

  private itemFromDto(
    series: ComicDto,
  ): { mangaId: string; imageUrl: string; title: string } | undefined {
    if (!series.slug) return undefined;
    return {
      mangaId: this.toSafeId(series.slug),
      imageUrl: series.coverThumbUrl ?? series.coverUrl ?? "",
      title: series.title ?? series.slug,
    };
  }

  private hasNextPage(meta?: Meta): boolean {
    if (!meta) return false;
    const current = meta.page ?? 1;
    const last = meta.totalPages ?? current;
    return current < last;
  }

  private parseStatus(status?: string | null): string {
    const s = (status ?? "").toLowerCase();
    if (s === "ongoing") return "Ongoing";
    if (s === "completed") return "Completed";
    if (s === "hiatus") return "Hiatus";
    if (s === "dropped") return "Cancelled";
    return "Unknown";
  }

  private parseDate(value?: string | null): Date {
    if (!value) return new Date(0);
    const date = new Date(value);
    return isNaN(date.getTime()) ? new Date(0) : date;
  }

  private toSafeId(slug: string): string {
    return slug.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g, (c) => {
      const enc = encodeURIComponent(c);
      return enc !== c
        ? enc
        : "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
    });
  }

  private safeDecode(id: string): string {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const [response, data] = await Application.scheduleRequest({
      url,
      method: "GET",
    });
    if (response.status === 404) throw new Error("Content not found");
    return JSON.parse(Application.arrayBufferToUTF8String(data)) as T;
  }
}

export const NuviaToon = new NuviaToonExtension();
