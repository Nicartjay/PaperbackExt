import {
  BasicRateLimiter,
  Chapter,
  ChapterDetails,
  ChapterProviding,
  ContentRating,
  DiscoverSection,
  DiscoverSectionItem,
  DiscoverSectionProviding,
  DiscoverSectionType,
  Extension,
  Form,
  MangaProviding,
  Metadata,
  PagedResults,
  SearchQuery,
  SearchResultItem,
  SearchResultsProviding,
  SettingsFormProviding,
  SourceManga,
  TagSection,
} from "@paperback/types";
import { load } from "cheerio";
import { getBaseUrlOverride, MangaCatalogSettingsForm } from "../mangacatalog/settings";
import { findRscObject, searchJson } from "../nextjs-rsc/flight";
import { resolveWebUrl, type Order } from "../public-html/template";

export interface PublicSeries {
  id: string;
  title: string;
  cover?: string | null;
  author?: string | null;
  artist?: string | null;
  synopsis?: string | null;
  status?: string | null;
  genres?: (string | null | undefined)[];
  altTitles?: string[];
  sharePath?: string;
}

export interface PublicChapter {
  id: string;
  number?: number | string | null;
  title?: string | null;
  date?: string | number | null;
  group?: string | null;
  locked?: boolean;
}

type Page = { items: PublicSeries[]; next?: boolean; nextCursor?: string };

export interface PublicDataConfig {
  name: string;
  baseUrl: string;
  contentRating: ContentRating;
  langCode: string;
  latest?: boolean;
  rateLimit?: { numberOfRequests: number; bufferInterval: number };
  sharePath: (id: string) => string;
  list: (client: PublicDataClient, page: number, order: Order, query: string, cursor?: string) => Promise<Page> | Page;
  details: (client: PublicDataClient, id: string) => Promise<PublicSeries> | PublicSeries;
  chapters: (client: PublicDataClient, id: string) => Promise<PublicChapter[]> | PublicChapter[];
  pages: (client: PublicDataClient, chapterId: string, mangaId: string) => Promise<string[]>;
}

export function queryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([field, value]) => `${encodeURIComponent(field)}=${encodeURIComponent(String(value))}`)
    .join("&");
  return query ? `?${query}` : "";
}

export function segment(value: string): string {
  // Stored IDs may already contain escapes produced by safeId().
  try { return encodeURIComponent(decodeURIComponent(value)); }
  catch { return encodeURIComponent(value); }
}
export function containsTitle(query: string, ...titles: (string | null | undefined)[]): boolean {
  const term = query.toLocaleLowerCase().trim();
  return !term || titles.some((title) => title?.toLocaleLowerCase().includes(term));
}

export class PublicDataClient {
  private readonly cache = new Map<string, { until: number; value: Promise<unknown> }>();

  constructor(private readonly getBaseUrl: () => string) {}

  get baseUrl(): string { return this.getBaseUrl(); }

  url(path: string | undefined | null, from = `${this.baseUrl}/`): string {
    return resolveWebUrl(path ?? undefined, from);
  }

  async request(path: string, accept: string, body?: unknown, headers?: Record<string, string>) {
    const url = this.url(path);
    if (!url) throw new Error("Invalid public API URL.");
    const [response, data] = await Application.scheduleRequest({
      url,
      method: body === undefined ? "GET" : "POST",
      headers: {
        accept,
        ...(body === undefined ? {}
          : { "content-type": typeof body === "string" ? "application/x-www-form-urlencoded" : "application/json" }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
    if (response.status >= 400) throw new Error(`Source returned HTTP ${response.status}.`);
    return { body: Application.arrayBufferToUTF8String(data), headers: response.headers ?? {} };
  }

  async json<T>(path: string, body?: unknown): Promise<T> {
    return JSON.parse((await this.request(path, "application/json", body)).body) as T;
  }

  async html(path: string) {
    return load((await this.request(path, "text/html")).body);
  }

  /** Read the published data from a Next.js page without executing its scripts. */
  async next<T>(
    path: string,
    matches: (obj: Record<string, unknown>) => boolean,
    direct = false,
  ): Promise<T> {
    const { body } = await this.request(path, direct ? "text/x-component" : "text/html",
      undefined, direct ? { rsc: "1" } : undefined);
    const result = nextModel(body, matches);
    if (!result) throw new Error("The public page did not contain the requested data.");
    return result as T;
  }

  async cachedJson<T>(path: string, seconds = 30): Promise<T> {
    const url = this.url(path);
    const cached = this.cache.get(url);
    if (cached && cached.until > Date.now()) return cached.value as Promise<T>;
    if (this.cache.size >= 128) this.cache.delete(this.cache.keys().next().value!);
    const value = this.json<T>(url);
    this.cache.set(url, { until: Date.now() + seconds * 1000, value });
    try {
      return await value;
    } catch (error) {
      if (this.cache.get(url)?.value === value) this.cache.delete(url);
      throw error;
    }
  }

  /** Consume a server-paginated list, dropping repeats and bounding bad totals. */
  async all<T>(
    fetch: (page: number) => Promise<{ items: T[]; next: boolean }>,
    id: (item: T) => string,
  ): Promise<T[]> {
    const found = new Map<string, T>();
    for (let page = 1; page <= 100; page++) {
      const response = await fetch(page);
      const previous = found.size;
      for (const entry of response.items) {
        const key = id(entry);
        if (key && !found.has(key)) found.set(key, entry);
      }
      if (!response.next || found.size === previous) break;
    }
    return [...found.values()];
  }
}

export function nextModel(body: string, matches: (obj: Record<string, unknown>) => boolean):
  Record<string, unknown> | undefined {
  if (/^\s*[0-9a-f]+:/i.test(body)) return findRscObject(body, matches);
  const $ = load(body);
  const data = $("#__NEXT_DATA__").text();
  if (data) {
    try {
      const result = searchJson(JSON.parse(data), matches);
      if (result) return result;
    } catch { /* The page may use flight rows instead. */ }
  }
  const flight = $("script").map((_, element) => {
    const value = /^\s*self\.__next_f\.push\((\[[\s\S]*?\])\)\s*;?\s*$/.exec($(element).text())?.[1];
    if (!value) return "";
    try {
      const row: unknown = JSON.parse(value);
      return Array.isArray(row) && row[0] === 1 && typeof row[1] === "string" ? row[1] : "";
    } catch { return ""; }
  }).get().join("");
  return findRscObject(flight, matches);
}

function safeId(id: string): string {
  return id.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/gu, (char) => encodeURIComponent(char));
}

function asDate(value: PublicChapter["date"]): Date | undefined {
  if (!value) return undefined;
  const date = new Date(typeof value === "number" && value < 10_000_000_000 ? value * 1000 : value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function statusOf(text: PublicSeries["status"]): string {
  if (/complete|finish|^end$/i.test(text ?? "")) return "Completed";
  if (/on.?going|publish|releas/i.test(text ?? "")) return "Ongoing";
  if (/hiatus|paused/i.test(text ?? "")) return "Hiatus";
  if (/drop|discontinu|cancel/i.test(text ?? "")) return "Cancelled";
  return "Unknown";
}

export class PublicDataExtension implements Extension, DiscoverSectionProviding,
  SearchResultsProviding, MangaProviding, ChapterProviding, SettingsFormProviding {
  private readonly limiter: BasicRateLimiter;
  private readonly client = new PublicDataClient(() =>
    getBaseUrlOverride(this.config.name) ?? this.config.baseUrl,
  );
  private readonly sharePaths = new Map<string, string>();

  constructor(private readonly config: PublicDataConfig) {
    this.limiter = new BasicRateLimiter("publicApi", {
      ...(config.rateLimit ?? { numberOfRequests: 3, bufferInterval: 1 }),
      ignoreImages: true,
    });
  }

  async initialise(): Promise<void> { this.limiter.registerInterceptor(); }
  async getSettingsForm(): Promise<Form> {
    return new MangaCatalogSettingsForm(this.config.name, this.config.baseUrl);
  }

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      { id: "popular", title: "Popular", type: DiscoverSectionType.simpleCarousel },
      ...(this.config.latest ? [{
        id: "latest", title: "Latest Updates", type: DiscoverSectionType.simpleCarousel,
      }] : []),
    ];
  }

  async getDiscoverSectionItems(section: DiscoverSection, metadata: Metadata | undefined):
    Promise<PagedResults<DiscoverSectionItem>> {
    const list = await this.list(section.id === "latest" ? "latest" : "popular", "", metadata);
    return {
      items: list.items.map(({ mangaId, title, imageUrl }) => ({
        type: "simpleCarouselItem", mangaId, title, imageUrl,
      })),
      metadata: list.metadata,
    };
  }

  async getSearchResults(
    query: SearchQuery<Metadata>, metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    return this.list("search", query.title?.trim() ?? "", metadata);
  }

  private async list(order: Order, query: string, metadata: Metadata | undefined):
    Promise<PagedResults<SearchResultItem>> {
    const meta = metadata as { page?: number; cursor?: string } | undefined;
    const page = meta?.page ?? 1;
    const { items, next, nextCursor } = await this.config.list(this.client, page, order, query, meta?.cursor);
    const seen = new Set<string>();
    return {
      items: items.flatMap((item) => {
        if (!item.id || !item.title?.trim() || seen.has(item.id)) return [];
        seen.add(item.id);
        const mangaId = safeId(item.id);
        if (item.sharePath) this.rememberPath(mangaId, item.sharePath);
        return [{ mangaId, title: item.title.trim(), imageUrl: this.cover(item.cover) }];
      }),
      metadata: !items.length ? undefined
        : nextCursor ? (meta?.cursor !== nextCursor ? { page: page + 1, cursor: nextCursor } : undefined)
          : next ? { page: page + 1 } : undefined,
    };
  }

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const item = await this.config.details(this.client, mangaId);
    if (!item?.title?.trim()) throw new Error("The source did not provide details for this series.");
    if (item.sharePath) this.rememberPath(mangaId, item.sharePath);
    const genres = [...new Set(item.genres?.flatMap((tag) => tag?.trim() ? [tag.trim()] : []) ?? [])];
    const tagGroups: TagSection[] = genres.length ? [{
      id: "genres", title: "Genres", tags: genres.map((name) => ({ id: name, title: name })),
    }] : [];
    return { mangaId, mangaInfo: {
      primaryTitle: item.title,
      secondaryTitles: (item.altTitles ?? []).filter((title) => title.trim() && title !== item.title),
      thumbnailUrl: this.cover(item.cover),
      author: item.author?.trim() || undefined,
      artist: item.artist?.trim() || undefined,
      synopsis: item.synopsis ?? "",
      status: statusOf(item.status),
      contentRating: this.config.contentRating,
      shareUrl: this.getMangaShareUrl(mangaId),
      tagGroups,
    } };
  }

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const items = await this.config.chapters(this.client, sourceManga.mangaId);
    const seen = new Set<string>();
    return items.flatMap((item, index) => {
      if (!item.id || item.locked || seen.has(item.id)) return [];
      seen.add(item.id);
      const value = item.number === null || item.number === undefined ? NaN : Number(item.number);
      const chapNum = Number.isFinite(value) ? value : items.length - index;
      return [{
        chapterId: safeId(item.id), sourceManga, chapNum,
        title: item.title?.trim() || `Chapter ${chapNum}`,
        publishDate: asDate(item.date),
        version: item.group ?? undefined,
        langCode: this.config.langCode, volume: 0,
      }];
    });
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const entries = await this.config.pages(this.client, chapter.chapterId, chapter.sourceManga.mangaId);
    const pages = [...new Set(entries.map((entry) => this.client.url(entry)).filter(Boolean))];
    if (!pages.length) throw new Error("No publicly available images were returned for this chapter.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  getMangaShareUrl(mangaId: string): string {
    const path = this.sharePaths.get(mangaId) ?? this.config.sharePath(mangaId);
    const fragment = path.indexOf("#");
    return this.client.url(path) + (fragment < 0 ? "" : path.slice(fragment));
  }

  private rememberPath(id: string, path: string): void {
    if (this.sharePaths.size >= 500) this.sharePaths.delete(this.sharePaths.keys().next().value!);
    this.sharePaths.set(id, path);
  }

  private cover(path: PublicSeries["cover"]): string {
    return this.client.url(path) || this.client.url("/favicon.ico");
  }
}
