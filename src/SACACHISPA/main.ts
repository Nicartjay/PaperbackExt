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
import { getHideLocked, SacachispaSettingsForm } from "./settings";

/*
 * Upstream #20576 moved Sacachispa to a JSON API. Verified live while porting:
 *   GET api.sacachispa.site/api/manga?page=&limit=            -> list + pagination
 *   GET /api/manga/search?q=&page=&limit=                     -> search
 *   GET /api/manga/{id|slug}                                  -> details
 *   GET /api/releases?mangaId={uuid}&page=&limit=500          -> chapters (one release each)
 *   GET /api/releases/{releaseId}/pages                       -> { data: { items: [{ url }] } }
 *   GET /api/releases?page=&limit=                            -> newest releases (latest)
 *
 * The previous port stored the bare slug and `series/<slug>/chapter/<n>`
 * chapter ids. The slug still resolves on /api/manga/{slug} (which returns the
 * UUID), and old chapter ids are mapped by chapter number, so existing library
 * entries keep working. New ids are `<uuid>` and `<releaseId>`.
 */

const SITE_URL = "https://sacachispa.site";
const API_URL = "https://api.sacachispa.site/api";
const CDN_URL = "https://cdn.sacachispa.site/";
const PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 100;
const CHAPTER_PAGE_SIZE = 500;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface Pagination {
  page: number;
  pages: number;
}

interface MangaListDto {
  id: string;
  slug: string;
  title: string;
  cover?: string | null;
  authors?: string[];
  status?: string | null;
  demographic?: string | null;
  genres?: string[];
}

interface NamedDto {
  name: string;
}

interface MangaDetailDto {
  id: string;
  slug: string;
  title: string;
  status?: string | null;
  authors?: NamedDto[];
  artists?: NamedDto[];
  genres?: NamedDto[];
  cover?: string | null;
  synopses?: { synopsis: string }[];
  titles?: { title: string }[];
  demographic?: string | null;
}

interface ReleaseDto {
  id: string;
  publishedAt?: string | null;
  chapter: {
    chapter: string;
    title?: string | null;
    patreonOnly?: boolean;
    freeAt?: string | null;
  };
  manga: MangaListDto;
}

class SacachispaInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    const isApi = request.url.startsWith(API_URL);
    request.headers = {
      ...request.headers,
      "user-agent": await Application.getDefaultUserAgent(),
      "accept-language": "en-US,en;q=0.5",
      referer: `${SITE_URL}/`,
      ...(isApi
        ? { accept: "application/json", origin: SITE_URL }
        : {
            accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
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

type Impl = Extension &
  SearchResultsProviding &
  MangaProviding &
  ChapterProviding &
  CloudflareBypassRequestProviding &
  SettingsFormProviding &
  DiscoverSectionProviding;

class SacachispaExtension implements Impl {
  requestManager = new SacachispaInterceptor("main");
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
    return new SacachispaSettingsForm();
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

    if (section.id === "latest") {
      // The newest 100 releases, like the site's homepage; later pages only
      // repeat these series, so there is no next page.
      const res = await this.fetchJson<{ data: ReleaseDto[] }>(
        `${API_URL}/releases?page=1&limit=${MAX_PAGE_SIZE}`,
      );
      const seen = new Set<string>();
      const items: DiscoverSectionItem[] = [];
      for (const r of res.data ?? []) {
        if (seen.has(r.manga.id)) continue;
        seen.add(r.manga.id);
        items.push({
          type: "simpleCarouselItem",
          mangaId: r.manga.id,
          imageUrl: this.coverUrl(r.manga.cover),
          title: r.manga.title,
          metadata: undefined,
        });
      }
      return { items, metadata: undefined };
    }

    const res = await this.fetchList(`${API_URL}/manga?page=${page}&limit=${PAGE_SIZE}`);
    return {
      items: res.data.map((m) => ({
        type: "featuredCarouselItem",
        mangaId: m.id,
        imageUrl: this.coverUrl(m.cover),
        title: m.title,
        metadata: undefined,
      })),
      metadata: res.pagination.page < res.pagination.pages ? { page: page + 1 } : undefined,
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
      ? `${API_URL}/manga/search?q=${encodeURIComponent(q)}&page=${page}&limit=${PAGE_SIZE}`
      : `${API_URL}/manga?page=${page}&limit=${PAGE_SIZE}`;
    const res = await this.fetchList(url);
    return {
      items: res.data.map((m) => ({
        mangaId: m.id,
        imageUrl: this.coverUrl(m.cover),
        title: m.title,
        subtitle: undefined,
        metadata: undefined,
      })),
      metadata: res.pagination.page < res.pagination.pages ? { page: page + 1 } : undefined,
    };
  }

  // ---------------------------------------------------------------- details

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const key = this.keyOf(mangaId);
    const d = (await this.fetchJson<{ data: MangaDetailDto }>(`${API_URL}/manga/${key}`)).data;

    const genres = [
      ...(d.demographic && d.demographic !== "NONE" ? [this.titleCase(d.demographic)] : []),
      ...(d.genres ?? []).map((g) => this.titleCase(g.name)),
    ];
    const tagGroups: TagSection[] = genres.length
      ? [
          {
            id: "genres",
            title: "Genres",
            tags: genres.map((g) => ({ id: g.toLowerCase().replace(/\s+/g, "-"), title: g })),
          },
        ]
      : [];

    const alt = [...new Set((d.titles ?? []).map((t) => t.title))].filter((t) => t !== d.title);
    const synopsis: string[] = [];
    if (d.synopses?.[0]?.synopsis) synopsis.push(d.synopses[0].synopsis);
    if (alt.length) synopsis.push(`**Alternative titles:**\n${alt.map((t) => `- ${t}`).join("\n")}`);

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: d.title,
        secondaryTitles: alt,
        thumbnailUrl: this.coverUrl(d.cover),
        author: (d.authors ?? []).map((a) => a.name).join(", ") || undefined,
        artist: (d.artists ?? []).map((a) => a.name).join(", ") || undefined,
        synopsis: synopsis.join("\n\n"),
        contentRating: ContentRating.MATURE,
        status: this.parseStatus(d.status),
        tagGroups,
        shareUrl: `${SITE_URL}/manga/${d.id}/${d.slug}`,
      },
    };
  }

  // ---------------------------------------------------------------- chapters

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const key = this.keyOf(sourceManga.mangaId);
    // Entries from before the site rewrite store the slug; the releases
    // endpoint needs the UUID.
    const uuid = UUID_RE.test(key)
      ? key
      : (await this.fetchJson<{ data: MangaDetailDto }>(`${API_URL}/manga/${key}`)).data.id;

    const hideLocked = getHideLocked();
    const chapters: Chapter[] = [];
    let page = 1;
    let pages = 1;
    do {
      const res = await this.fetchJson<{ data: ReleaseDto[]; pagination: Pagination }>(
        `${API_URL}/releases?mangaId=${uuid}&page=${page}&limit=${CHAPTER_PAGE_SIZE}`,
      );
      pages = res.pagination?.pages ?? 1;
      for (const r of res.data ?? []) {
        const freeAt = r.chapter.freeAt ? Date.parse(r.chapter.freeAt) : NaN;
        const locked = Number.isFinite(freeAt) ? freeAt > Date.now() : !!r.chapter.patreonOnly;
        if (locked && hideLocked) continue;
        const num = parseFloat(r.chapter.chapter);
        const title = r.chapter.title?.trim();
        chapters.push({
          // `<releaseId>` is what the pages endpoint takes; the chapter number
          // follows so old number-based ids can be recognised.
          chapterId: `${r.id}/${r.chapter.chapter}`,
          sourceManga,
          title: `${locked ? "🔒 " : ""}Chapter ${r.chapter.chapter}${title ? ` - ${title}` : ""}`,
          volume: 0,
          chapNum: Number.isFinite(num) ? num : -1,
          publishDate: this.parseDate(r.publishedAt),
          langCode: "🇬🇧",
        });
      }
    } while (page++ < pages);

    return chapters.sort((a, b) => b.chapNum - a.chapNum);
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const decoded = this.safeDecode(chapter.chapterId).replace(/^\/+/, "");
    let releaseId = decoded.split("/")[0];

    if (!UUID_RE.test(releaseId)) {
      // Pre-rewrite id: `series/<slug>/chapter/<number>`. Map it by number.
      const wanted = decoded.match(/chapter\/([0-9]+(?:\.[0-9]+)?)/)?.[1];
      if (!wanted) throw new Error("Refresh the chapter list");
      const list = await this.getChapters({ ...chapter.sourceManga });
      const hit = list.find((c) => c.chapNum === parseFloat(wanted) && !c.title?.startsWith("🔒"));
      if (!hit) throw new Error("Chapter not found. Refresh the chapter list.");
      releaseId = hit.chapterId.split("/")[0];
    }

    const [response, data] = await Application.scheduleRequest({
      url: `${API_URL}/releases/${releaseId}/pages`,
      method: "GET",
    });
    const text = Application.arrayBufferToUTF8String(data);
    if (response.status === 403) {
      let message = "This chapter is exclusive for Patreon patrons.";
      try {
        message = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? message;
      } catch {
        // keep the default
      }
      throw new Error(message);
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Sacachispa returned HTTP ${response.status}`);
    }
    const json = JSON.parse(text) as { data?: { items?: { url: string }[] } };
    const pages = (json.data?.items ?? []).map((p) => p.url).filter(Boolean);
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  async getMangaShareUrl(mangaId: string): Promise<string> {
    const key = this.keyOf(mangaId);
    return `${SITE_URL}/manga/${key}/${key}`;
  }

  // ---------------------------------------------------------------- helpers

  private async fetchList(
    url: string,
  ): Promise<{ data: MangaListDto[]; pagination: Pagination }> {
    const res = await this.fetchJson<{ data: MangaListDto[]; pagination: Pagination }>(url);
    return {
      data: res.data ?? [],
      pagination: res.pagination ?? { page: 1, pages: 1 },
    };
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status === 404) throw new Error("Content not found");
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Sacachispa returned HTTP ${response.status}`);
    }
    return JSON.parse(Application.arrayBufferToUTF8String(data)) as T;
  }

  /** Accepts the new UUID id and the pre-rewrite bare slug (or `series/<slug>`). */
  private keyOf(mangaId: string): string {
    const d = this.safeDecode(mangaId).replace(/^\/+|\/+$/g, "");
    const i = d.indexOf("series/");
    return (i >= 0 ? d.slice(i + 7) : d).split("/")[0];
  }

  private coverUrl(cover?: string | null): string {
    if (!cover) return "";
    return /^https?:\/\//.test(cover) ? cover : `${CDN_URL}${cover.replace(/^\/+/, "")}`;
  }

  private titleCase(s: string): string {
    return s
      .toLowerCase()
      .split(/[\s_]+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  private parseStatus(status?: string | null): string {
    switch (status) {
      case "ONGOING":
        return "Ongoing";
      case "COMPLETED":
        return "Completed";
      case "HIATUS":
        return "Hiatus";
      case "DROPPED":
        return "Cancelled";
      default:
        return "Unknown";
    }
  }

  private parseDate(v?: string | null): Date {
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

export const Sacachispa = new SacachispaExtension();
