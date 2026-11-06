import {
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
  Tag,
  TagSection,
} from "@paperback/types";

const BASE_URL = "https://mangalix.com";
const DOMAIN = "mangalix.com";
const CATALOG_START_REGEX = /\[\{id\s*:/g;

// Image host shortcodes used in the chapter page arrays.
const IMAGE_HOST_MAP: Record<string, string> = {
  $TEMP: "https://temp.compsci88.com",
  $HOT: "https://scans-hot.planeptune.us",
  $LST: "https://scans.lastation.us",
  $LOW: "https://official.lowee.us",
  $MFK: "https://images.mangafreak.me",
};

interface MangaDto {
  slug?: string;
  title?: string;
  description?: string;
  coverImage?: string;
  author?: string;
  status?: string;
  rating?: number;
  releaseYear?: number;
  genres?: string[];
  latestChapter?: { releaseDate?: string };
}

interface ChapterDto {
  id?: string;
  number?: number;
  title?: string;
  releaseDate?: string;
  pages?: string[];
}

class MangaLixInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    request.headers = {
      ...request.headers,
      referer: `${BASE_URL}/`,
      "user-agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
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
        method: request.method,
        headers: request.headers,
      });
    }
    return data;
  }
}

export class MangaLixExtension
  implements
    Extension,
    SearchResultsProviding,
    MangaProviding,
    ChapterProviding,
    CloudflareBypassRequestProviding
{
  requestManager = new MangaLixInterceptor("mangalixInterceptor");
  cookieStorageInterceptor = new CookieStorageInterceptor({
    storage: "stateManager",
  });

  private catalogCache: MangaDto[] | null = null;
  private chaptersCache = new Map<string, ChapterDto[]>();

  async initialise(): Promise<void> {
    this.requestManager.registerInterceptor();
    this.cookieStorageInterceptor.registerInterceptor();
  }

  // === Discover ===

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      {
        id: "popular",
        title: "Popular",
        type: DiscoverSectionType.simpleCarousel,
      },
      {
        id: "latest",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const catalog = await this.loadCatalog();
    let list = catalog;
    if (section.id === "latest") {
      list = catalog
        .slice()
        .sort((a, b) => this.latestTimestamp(b) - this.latestTimestamp(a));
    }
    const items: DiscoverSectionItem[] = list.map((m) => ({
      type: "simpleCarouselItem",
      mangaId: this.toSafeId(m.slug ?? ""),
      title: m.title ?? "",
      imageUrl: this.resolveCover(m.coverImage),
    }));
    return { items, metadata: undefined };
  }

  // === Search ===

  async getSearchResults(query: SearchQuery<Metadata>): Promise<PagedResults<SearchResultItem>> {
    const catalog = await this.loadCatalog();
    const terms = (query.title ?? "")
      .toLowerCase()
      .split(/\s+/)
      .filter((t: string) => t.length > 0);

    const filtered =
      terms.length === 0
        ? catalog
        : catalog.filter((m) => {
            const haystack =
              `${m.title ?? ""} ${m.author ?? ""} ${m.slug ?? ""}`.toLowerCase();
            return terms.every((t: string) => haystack.includes(t));
          });

    const items: SearchResultItem[] = filtered.map((m) => ({
      mangaId: this.toSafeId(m.slug ?? ""),
      title: m.title ?? "",
      imageUrl: this.resolveCover(m.coverImage),
    }));
    return { items, metadata: undefined };
  }

  // === Manga details ===

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const slug = this.safeDecode(mangaId);
    const catalog = await this.loadCatalog();
    const dto = catalog.find((m) => m.slug === slug);

    const tags: Tag[] = (dto?.genres ?? [])
      .filter((g) => g && g.trim().length > 0)
      .map((g) => ({ id: g.toLowerCase().replace(/\s+/g, "-"), title: g }));
    const tagGroups: TagSection[] =
      tags.length > 0 ? [{ id: "genres", title: "Genres", tags }] : [];

    return {
      mangaId,
      mangaInfo: {
        primaryTitle: dto?.title ?? slug,
        secondaryTitles: [],
        thumbnailUrl: this.resolveCover(dto?.coverImage),
        synopsis: dto?.description ?? "",
        author: dto?.author || undefined,
        status: this.parseStatus(dto?.status),
        contentRating: ContentRating.MATURE,
        tagGroups,
        shareUrl: `${BASE_URL}/manga/${slug}`,
      },
    };
  }

  async getMangaShareUrl(mangaId: string): Promise<string> {
    return `${BASE_URL}/manga/${this.safeDecode(mangaId)}`;
  }

  // === Chapters ===

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const slug = this.safeDecode(sourceManga.mangaId);
    const list = await this.loadChapters(slug);

    return list.map((c) => {
      const num = c.number ?? 0;
      const numStr = String(num).replace(/\.0$/, "");
      return {
        chapterId: this.toSafeId(`${slug}#${c.id ?? numStr}#${numStr}`),
        title: c.title && c.title.trim().length > 0 ? c.title : `Chapter ${numStr}`,
        chapNum: num,
        publishDate: this.parseDate(c.releaseDate),
        sourceManga,
        langCode: "🇬🇧",
      };
    });
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const decoded = this.safeDecode(chapter.chapterId);
    const [slug, chapId] = decoded.split("#");
    const list = await this.loadChapters(slug);
    const dto =
      list.find((c) => (c.id ?? "") === chapId) ??
      list.find((c) => (c.number ?? 0) === chapter.chapNum);

    const pages = (dto?.pages ?? []).map((p) => this.resolveImageUrl(p));
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  // === Cloudflare bypass ===

  async cloudflareBypassCompleted(
    _request: Request,
    cookies: Cookie[],
    _localStorage: Record<string, string>,
  ): Promise<void> {
    for (const cookie of this.cookieStorageInterceptor.cookies) {
      this.cookieStorageInterceptor.deleteCookie(cookie);
    }
    const now = Date.now();
    for (const cookie of cookies) {
      if (!cookie.expires || cookie.expires.getTime() > now) {
        this.cookieStorageInterceptor.setCookie(cookie);
      }
    }
  }

  // === Catalog loading ===

  private async loadCatalog(): Promise<MangaDto[]> {
    if (this.catalogCache) return this.catalogCache;

    const homeHtml = await this.fetchString(BASE_URL);
    // Upstream #20357: the catalog moved out of main-*.js into a separate
    // `manga-data-*.js` that the home page modulepreloads.
    const scriptMatch =
      homeHtml.match(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']*\/assets\/manga-data-[^"']+)["']/i) ??
      homeHtml.match(/<link[^>]+href=["']([^"']*\/assets\/manga-data-[^"']+)["'][^>]*>/i) ??
      homeHtml.match(/<script[^>]*src=["']([^"']*assets\/main-[^"']*)["'][^>]*>/i);
    if (!scriptMatch) throw new Error("MangaLix: could not locate catalog script");
    const scriptUrl = this.absoluteUrl(scriptMatch[1]);
    const scriptBody = await this.fetchString(scriptUrl);

    const candidates = this.extractCatalogCandidates(scriptBody);
    for (const candidate of candidates) {
      if (
        candidate.length > 0 &&
        candidate.every(
          (m) =>
            typeof m.slug === "string" &&
            m.slug.trim().length > 0 &&
            typeof m.title === "string" &&
            m.title.trim().length > 0,
        )
      ) {
        const seen = new Set<string>();
        const deduped: MangaDto[] = [];
        for (const m of candidate) {
          const key = m.slug as string;
          if (!seen.has(key)) {
            seen.add(key);
            deduped.push(m);
          }
        }
        this.catalogCache = deduped;
        return deduped;
      }
    }
    throw new Error("MangaLix: no valid catalog found in script");
  }

  private extractCatalogCandidates(script: string): MangaDto[][] {
    const results: MangaDto[][] = [];
    CATALOG_START_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = CATALOG_START_REGEX.exec(script)) !== null) {
      try {
        const parser = new JsLiteralParser(script, match.index);
        const value = parser.parseValue();
        if (Array.isArray(value)) {
          results.push(value as MangaDto[]);
        }
      } catch {
        // ignore malformed candidate, try next match
      }
    }
    return results;
  }

  /**
   * Upstream #20357: the site no longer ships one `chapters.json.gz` archive;
   * each series has its own `/chapters/{slug}.json` (verified live: 168
   * chapters for a 1.4 MB file). Cached per slug for the session.
   */
  private async loadChapters(slug: string): Promise<ChapterDto[]> {
    const cached = this.chaptersCache.get(slug);
    if (cached) return cached;

    const [response, data] = await Application.scheduleRequest({
      url: `${BASE_URL}/chapters/${encodeURIComponent(slug)}.json`,
      method: "GET",
      headers: { accept: "application/json" },
    });
    if (response.status === 404) {
      throw new Error(`MangaLix: chapters not found for ${slug}`);
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`MangaLix returned HTTP ${response.status}`);
    }

    const parsed = JSON.parse(Application.arrayBufferToUTF8String(data)) as ChapterDto[];
    const list = Array.isArray(parsed) ? parsed : [];
    this.chaptersCache.set(slug, list);
    return list;
  }

  // === Helpers ===

  private latestTimestamp(m: MangaDto): number {
    const d = this.parseDate(m.latestChapter?.releaseDate);
    return d.getTime();
  }

  private resolveCover(cover?: string): string {
    if (!cover) return "";
    const trimmed = cover.trim();
    if (trimmed.startsWith("http")) return trimmed;
    if (trimmed.startsWith("//")) return `https:${trimmed}`;
    return `${BASE_URL}/${trimmed.replace(/^\/+/, "")}`;
  }

  private resolveImageUrl(raw: string): string {
    if (!raw) return "";
    let url = raw.trim();
    for (const [code, host] of Object.entries(IMAGE_HOST_MAP)) {
      if (url.startsWith(code)) {
        return host + url.slice(code.length);
      }
    }
    if (url.startsWith("/cdn-readmanga/")) {
      return `https://cdn.readmanga.cc${url.slice("/cdn-readmanga".length)}`;
    }
    if (url.startsWith("http")) return url;
    if (url.startsWith("//")) return `https:${url}`;
    if (url.startsWith("/")) return `${BASE_URL}${url}`;
    return url;
  }

  private parseStatus(status?: string): string {
    const s = (status ?? "")
      .toLowerCase()
      .replace(/-/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (["ongoing", "publishing", "releasing", "active"].includes(s))
      return "Ongoing";
    if (["completed", "complete", "finished"].includes(s)) return "Completed";
    if (["hiatus", "on hiatus", "paused"].includes(s)) return "Hiatus";
    if (["cancelled", "canceled", "dropped", "axed", "discontinued"].includes(s))
      return "Cancelled";
    return "Unknown";
  }

  private parseDate(dateText?: string): Date {
    if (!dateText) return new Date(0);
    const direct = new Date(dateText);
    if (!isNaN(direct.getTime())) return direct;
    return new Date(0);
  }

  private absoluteUrl(url: string): string {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    if (url.startsWith("//")) return `https:${url}`;
    if (url.startsWith("/")) return `${BASE_URL}${url}`;
    return `${BASE_URL}/${url}`;
  }

  private toSafeId(slug: string): string {
    return slug.replace(/[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g, (c) =>
      encodeURIComponent(c),
    );
  }

  private safeDecode(id: string): string {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }

  private async fetchString(url: string): Promise<string> {
    const [response, data] = await Application.scheduleRequest({
      url,
      method: "GET",
    });
    if (response.status === 404) {
      throw new Error(`MangaLix: not found (${url})`);
    }
    return Application.arrayBufferToUTF8String(data);
  }
}

// ============================================================================
// JS object-literal parser (recursive descent). Handles unquoted identifier
// keys, single/double-quoted strings with escapes, numbers, booleans, null and
// undefined, and trailing commas. Ported from the upstream JsLiteralParser.
// ============================================================================

type JsValue =
  | string
  | number
  | boolean
  | null
  | JsValue[]
  | { [key: string]: JsValue };

class JsLiteralParser {
  private src: string;
  private pos: number;

  constructor(src: string, start: number) {
    this.src = src;
    this.pos = start;
  }

  parseValue(): JsValue {
    this.skipWs();
    const c = this.src[this.pos];
    if (c === "{") return this.parseObject();
    if (c === "[") return this.parseArray();
    // Upstream #20357: long descriptions are emitted as template literals
    // (no `${}` interpolation in the data), which parse like quoted strings.
    if (c === '"' || c === "'" || c === "`") return this.parseString();
    if (c === "-" || c === "+" || (c >= "0" && c <= "9")) return this.parseNumber();
    return this.parseKeyword();
  }

  private parseObject(): { [key: string]: JsValue } {
    const obj: { [key: string]: JsValue } = {};
    this.expect("{");
    this.skipWs();
    if (this.src[this.pos] === "}") {
      this.pos++;
      return obj;
    }
    for (;;) {
      this.skipWs();
      let key: string;
      const c = this.src[this.pos];
      if (c === '"' || c === "'" || c === "`") {
        key = this.parseString();
      } else {
        key = this.parseIdentifier();
      }
      this.skipWs();
      this.expect(":");
      const value = this.parseValue();
      obj[key] = value;
      this.skipWs();
      const next = this.src[this.pos];
      if (next === ",") {
        this.pos++;
        this.skipWs();
        if (this.src[this.pos] === "}") {
          this.pos++;
          return obj;
        }
        continue;
      }
      if (next === "}") {
        this.pos++;
        return obj;
      }
      throw new Error(`JsLiteralParser: unexpected char '${next}' in object`);
    }
  }

  private parseArray(): JsValue[] {
    const arr: JsValue[] = [];
    this.expect("[");
    this.skipWs();
    if (this.src[this.pos] === "]") {
      this.pos++;
      return arr;
    }
    for (;;) {
      const value = this.parseValue();
      arr.push(value);
      this.skipWs();
      const next = this.src[this.pos];
      if (next === ",") {
        this.pos++;
        this.skipWs();
        if (this.src[this.pos] === "]") {
          this.pos++;
          return arr;
        }
        continue;
      }
      if (next === "]") {
        this.pos++;
        return arr;
      }
      throw new Error(`JsLiteralParser: unexpected char '${next}' in array`);
    }
  }

  private parseString(): string {
    const quote = this.src[this.pos];
    this.pos++;
    let out = "";
    while (this.pos < this.src.length) {
      const c = this.src[this.pos];
      if (c === "\\") {
        this.pos++;
        const e = this.src[this.pos];
        switch (e) {
          case '"':
          case "'":
          case "\\":
          case "/":
            out += e;
            this.pos++;
            break;
          case "b":
            out += "\b";
            this.pos++;
            break;
          case "f":
            out += "\f";
            this.pos++;
            break;
          case "n":
            out += "\n";
            this.pos++;
            break;
          case "r":
            out += "\r";
            this.pos++;
            break;
          case "t":
            out += "\t";
            this.pos++;
            break;
          case "v":
            out += "\v";
            this.pos++;
            break;
          case "0":
            out += "\0";
            this.pos++;
            break;
          case "x": {
            this.pos++;
            const hex = this.src.substr(this.pos, 2);
            out += String.fromCharCode(parseInt(hex, 16));
            this.pos += 2;
            break;
          }
          case "u": {
            this.pos++;
            if (this.src[this.pos] === "{") {
              this.pos++;
              let hex = "";
              while (this.src[this.pos] !== "}") {
                hex += this.src[this.pos];
                this.pos++;
              }
              this.pos++; // consume }
              out += String.fromCodePoint(parseInt(hex, 16));
            } else {
              const hex = this.src.substr(this.pos, 4);
              out += String.fromCharCode(parseInt(hex, 16));
              this.pos += 4;
            }
            break;
          }
          case "\n":
            // line continuation
            this.pos++;
            break;
          default:
            out += e;
            this.pos++;
            break;
        }
      } else if (c === quote) {
        this.pos++;
        return out;
      } else {
        out += c;
        this.pos++;
      }
    }
    throw new Error("JsLiteralParser: unterminated string");
  }

  private parseNumber(): number {
    const start = this.pos;
    if (this.src[this.pos] === "-" || this.src[this.pos] === "+") this.pos++;
    while (this.pos < this.src.length && /[0-9]/.test(this.src[this.pos])) this.pos++;
    if (this.src[this.pos] === ".") {
      this.pos++;
      while (this.pos < this.src.length && /[0-9]/.test(this.src[this.pos]))
        this.pos++;
    }
    if (this.src[this.pos] === "e" || this.src[this.pos] === "E") {
      this.pos++;
      if (this.src[this.pos] === "-" || this.src[this.pos] === "+") this.pos++;
      while (this.pos < this.src.length && /[0-9]/.test(this.src[this.pos]))
        this.pos++;
    }
    return Number(this.src.slice(start, this.pos));
  }

  private parseKeyword(): JsValue {
    const id = this.parseIdentifier();
    if (id === "true") return true;
    if (id === "false") return false;
    if (id === "null" || id === "undefined") return null;
    // Upstream #20357: minified bundles write `undefined` as `void 0`.
    if (id === "void") {
      this.parseValue();
      return null;
    }
    return id;
  }

  private parseIdentifier(): string {
    const start = this.pos;
    while (
      this.pos < this.src.length &&
      /[A-Za-z0-9_$]/.test(this.src[this.pos])
    ) {
      this.pos++;
    }
    if (this.pos === start) {
      throw new Error(
        `JsLiteralParser: expected identifier at ${this.pos} ('${this.src[this.pos]}')`,
      );
    }
    return this.src.slice(start, this.pos);
  }

  private skipWs(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) this.pos++;
  }

  private expect(ch: string): void {
    if (this.src[this.pos] !== ch) {
      throw new Error(
        `JsLiteralParser: expected '${ch}' at ${this.pos} ('${this.src[this.pos]}')`,
      );
    }
    this.pos++;
  }
}

export const MangaLix = new MangaLixExtension();
