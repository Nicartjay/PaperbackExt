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
import { load, type Cheerio, type CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import { getBaseUrlOverride, MangaCatalogSettingsForm } from "../mangacatalog/settings";

export type Order = "popular" | "latest" | "search";
type Attr = readonly [selector: string, attribute: string];

interface SeriesCard {
  path: string;
  title: string;
  image?: string;
  author?: string;
  synopsis?: string;
}

export interface PublicHtmlConfig {
  name: string;
  baseUrl: string;
  contentRating: ContentRating;
  langCode: string;
  /** Keep existing IDs from ports that stripped leading and trailing slashes. */
  relativeIds?: boolean;
  list?: {
    path: (page: number, order: Order, title: string) => string;
    card: string;
    link: string;
    title?: string;
    cover?: string;
    next?: string | ((page: number) => string);
    include?: (path: string, title: string) => boolean;
    latest?: boolean;
    /** Client-side search for sites that return the entire catalog. */
    searchAttribute?: string;
    sortAttribute?: (order: Order) => string;
  };
  series?: SeriesCard[];
  details?: {
    title?: string;
    coverAttribute?: string;
    cover?: string;
    author?: string;
    artist?: string;
    synopsis?: string;
    genres?: string;
    status?: string;
    field?: (document: CheerioAPI, label: string) => string;
    query?: string;
  };
  chapters?: {
    link: string;
    attribute?: string;
    title?: string;
    date?: string;
    include?: (chapterPath: string, seriesPath: string) => boolean;
    number?: (chapterPath: string) => number | undefined;
    reverse?: boolean;
    query?: string;
    pathSuffix?: string;
    /** A listing may contain both serials and single-page galleries. */
    oneShotWhen?: string;
    /** Parse the chapter's number from its visible label as well as its URL. */
    numberFromTitle?: boolean;
  };
  pages: Attr[];
  pageIncludes?: string;
  /** Do not advertise a gallery when the public document exposes no pages. */
  verifySingleChapter?: boolean;
}

// Retain only ordinary HTTP(S) links. Resolve relative links against the
// fetched document, and don't turn off-site navigation into local source IDs.
const HTTP_URL = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?([?][^#]*)?$/i;
export function resolveWebUrl(href: string | undefined, from: string): string {
  const target = href?.trim().split("#")[0] ?? "";
  if (!target || /^[a-z][a-z\d+.-]*:/i.test(target) && !HTTP_URL.test(target)) {
    return "";
  }
  if (HTTP_URL.test(target)) return target;
  const match = HTTP_URL.exec(from);
  if (!match) return "";
  if (target.startsWith("//")) return `${match[1].split(":")[0]}:${target}`;
  if (target.startsWith("?")) return `${match[1]}${match[2] || "/"}${target}`;
  const sep = target.indexOf("?");
  const path = sep < 0 ? target : target.slice(0, sep);
  const query = sep < 0 ? "" : target.slice(sep);
  const raw = path.startsWith("/")
    ? path
    : (match[2] || "/").replace(/[^/]*$/, "") + path;
  const segments: string[] = [];
  for (const part of raw.split("/")) {
    if (part === "..") segments.pop();
    else if (part && part !== ".") segments.push(part);
  }
  const suffix = raw.endsWith("/") && segments.length ? "/" : "";
  return `${match[1]}/${segments.join("/")}${suffix}${query}`;
}

export function sameSitePath(href: string | undefined, from: string): string {
  const match = HTTP_URL.exec(resolveWebUrl(href, from));
  const origin = HTTP_URL.exec(from)?.[1];
  if (!match || !origin) return "";
  const canonical = (value: string) => value.toLowerCase().replace(/^https?:\/\/(?:www\.)?/, "");
  if (canonical(match[1]) !== canonical(origin)) return "";
  return ((match[2] || "/") + (match[3] || "")).replace(
    /[^A-Za-z0-9._\-@()[\]%?#+=/&:]/g,
    (character) => encodeURIComponent(character),
  );
}

function text(el: Cheerio<AnyNode>): string {
  return el.text().replace(/\s+/g, " ").trim();
}

export function pageImage(el: Cheerio<AnyNode>, from: string): string {
  const background = /url\(['"]?([^'")]+)['"]?\)/i.exec(el.attr("style") || "")?.[1];
  const srcset = el.attr("srcset")?.split(",").map((entry) => entry.trim().split(/\s+/));
  const largest = srcset?.sort((a, b) => (parseFloat(b[1]) || 0) - (parseFloat(a[1]) || 0))[0]?.[0];
  for (const src of [el.attr("data-src"), el.attr("data-lazy-src"), el.attr("data-original"), largest, el.attr("src"), background]) {
    const url = resolveWebUrl(src, from);
    if (url) return url;
  }
  return "";
}

export class PublicHtmlExtension implements Extension,
  DiscoverSectionProviding, SearchResultsProviding, MangaProviding,
  ChapterProviding, SettingsFormProviding {
  private readonly limiter = new BasicRateLimiter("catalog", {
    numberOfRequests: 2,
    bufferInterval: 1,
    ignoreImages: true,
  });

  constructor(private readonly config: PublicHtmlConfig) {}

  async initialise(): Promise<void> {
    this.limiter.registerInterceptor();
  }

  protected get baseUrl(): string {
    return getBaseUrlOverride(this.config.name) ?? this.config.baseUrl.replace(/\/+$/, "");
  }

  async getSettingsForm(): Promise<Form> {
    return new MangaCatalogSettingsForm(this.config.name, this.config.baseUrl);
  }

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    const sections: DiscoverSection[] = [{
      id: "popular",
      title: this.config.list ? "Popular" : "Titles",
      type: DiscoverSectionType.simpleCarousel,
    }];
    if (this.config.list?.latest) {
      sections.push({
        id: "latest",
        title: "Latest Updates",
        type: DiscoverSectionType.simpleCarousel,
      });
    }
    return sections;
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    const result = await this.browse(section.id === "latest" ? "latest" : "popular", "", metadata);
    return {
      items: result.items.map(({ mangaId, title, imageUrl }) => ({
        type: "simpleCarouselItem",
        mangaId,
        title,
        imageUrl,
      })),
      metadata: result.metadata,
    };
  }

  async getSearchResults(
    query: SearchQuery<Metadata>,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    return this.browse("search", query.title?.trim() ?? "", metadata);
  }

  private async browse(
    order: Order,
    title: string,
    metadata: Metadata | undefined,
  ): Promise<PagedResults<SearchResultItem>> {
    const list = this.config.list;
    const page = (metadata as { page?: number } | undefined)?.page ?? 1;
    const item = (series: SeriesCard): SearchResultItem => ({
      mangaId: this.idFromPath(series.path),
      title: series.title,
      imageUrl: resolveWebUrl(series.image, this.baseUrl) || `${this.baseUrl}/favicon.ico`,
      metadata: undefined,
    });
    if (!list) {
      const term = title.toLowerCase();
      return {
        items: (this.config.series ?? [])
          .filter((entry) => [entry.title, entry.author].some((v) => v?.toLowerCase().includes(term)))
          .map(item),
      };
    }

    const url = `${this.baseUrl}${list.path(page, order, title)}`;
    const $ = await this.fetchDocument(url);
    const cards = new Map<string, SeriesCard>();
    const sortAttr = list.sortAttribute?.(order);
    const weights = new Map<string, number>();
    $(list.card).each((_, node) => {
      const card = $(node);
      const link = card.is(list.link) ? card : card.find(list.link).first();
      const path = sameSitePath(link.attr("href"), url);
      const img = card.is(list.cover ?? "img") ? card : card.find(list.cover ?? "img").first();
      const name = text(list.title ? card.find(list.title).first() : link) ||
        link.attr("title") || img.attr("alt") || "";
      if (list.searchAttribute !== undefined && title &&
        !(card.attr(list.searchAttribute) || name).toLowerCase().includes(title.toLowerCase())) return;
      if (path && name && !cards.has(path) && (list.include?.(path, name) ?? true)) {
        cards.set(path, { path, title: name, image: pageImage(img, url) });
        if (sortAttr) weights.set(path, Number(card.attr(sortAttr)) || 0);
      }
    });
    const next = typeof list.next === "function" ? list.next(page) : list.next;
    const entries = [...cards.values()];
    if (sortAttr) entries.sort((a, b) => (weights.get(b.path) ?? 0) - (weights.get(a.path) ?? 0));
    return {
      items: entries.map(item),
      metadata: cards.size && next && $(next).length ? { page: page + 1 } : undefined,
    };
  }

  getMangaShareUrl(mangaId: string): string {
    return `${this.baseUrl}/${mangaId.replace(/^\/+/, "")}`;
  }

  protected idFromPath(path: string): string {
    return this.config.relativeIds ? path.replace(/^\/+|\/+$/g, "") : path;
  }

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const url = this.getMangaShareUrl(mangaId);
    const entry = this.config.series?.find((series) => series.path === mangaId);
    const spec = this.config.details;
    const $ = spec || !entry ? await this.fetchDocument(url + (spec?.query ?? "")) : load("");
    const field = (key: string) => spec?.field?.($, key) || "";
    const cover = $(spec?.cover ?? ".summary_image img").first();
    const tags = [...new Set([
      ...$(spec?.genres ?? "a[rel=tag]").map((_, el) => text($(el))).get(),
      ...field("genre").split(",").map((name) => name.trim()),
    ].filter(Boolean))];
    const tagGroups: TagSection[] = tags.length ? [{
      id: "genres",
      title: "Genres",
      tags: tags.map((name) => ({ id: name, title: name })),
    }] : [];
    const status = text($(spec?.status ?? ".manga-detail .info p.type").first()) || field("status");
    const synopsis = text($(spec?.synopsis ?? ".entry-summary").first());
    return {
      mangaId,
      mangaInfo: {
        primaryTitle: field("title") || text($(spec?.title ?? "h1").first()) || entry?.title || mangaId,
        secondaryTitles: field("alternative").split(/[,;]/).map((name) => name.trim()).filter(Boolean),
        thumbnailUrl: (spec?.coverAttribute ? resolveWebUrl(cover.attr(spec.coverAttribute), url) : pageImage(cover, url)) ||
          resolveWebUrl($('meta[property="og:image"]').attr("content") ?? entry?.image, url) ||
          `${this.baseUrl}/favicon.ico`,
        author: text($(spec?.author ?? "[itemprop=author]").first()) || field("author") || entry?.author,
        artist: text($(spec?.artist ?? "[itemprop=illustrator]").first()) || field("artist") || undefined,
        synopsis: synopsis || $('meta[property="og:description"]').attr("content") || entry?.synopsis || "",
        status: /complet|finish|^end$/i.test(status) ? "Completed"
          : /ongoing|publishing/i.test(status) ? "Ongoing"
            : /hiatus/i.test(status) ? "Hiatus"
              : /discontinued|cancel/i.test(status) ? "Cancelled" : "Unknown",
        tagGroups,
        contentRating: this.config.contentRating,
        shareUrl: url,
      },
    };
  }

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const common = { sourceManga, volume: 0, langCode: this.config.langCode };
    const spec = this.config.chapters;
    const oneShot = { ...common, chapterId: sourceManga.mangaId, chapNum: 1, title: "Full comic" };
    if (!spec) {
      if (this.config.verifySingleChapter) {
        const url = this.getMangaShareUrl(sourceManga.mangaId);
        if (!this.images(await this.fetchDocument(url), url).length) return [];
      }
      return [oneShot];
    }
    const share = this.getMangaShareUrl(sourceManga.mangaId);
    const url = (spec.pathSuffix ? share.replace(/\/+$/, "") + spec.pathSuffix : share) + (spec.query ?? "");
    const $ = await this.fetchDocument(url);
    const rows = new Map<string, { title: string; date?: Date }>();
    $(spec.link).each((_, node) => {
      const link = $(node);
      const path = sameSitePath(link.attr(spec.attribute ?? "href"), url);
      if (!path || rows.has(path) || spec.include?.(path, sourceManga.mangaId) === false) return;
      const title = text(spec.title ? link.find(spec.title).first() : link) ||
        path.replace(/\/+$/, "").split("/").pop()?.replace(/-/g, " ") || "";
      const dateEl = spec.date
        ? link.find(spec.date).first().add(link.parent().find(spec.date).first()).first()
        : undefined;
      const dateText = dateEl ? dateEl.attr("datetime") || text(dateEl) : "";
      const date = dateText.replace(/(\b[A-Za-z]{3} )(\d{2})$/, (_, month, year) => `${month}20${year}`);
      const timestamp = Date.parse(date);
      rows.set(path, { title, date: Number.isFinite(timestamp) ? new Date(timestamp) : undefined });
    });
    if (!rows.size && spec.oneShotWhen && $(spec.oneShotWhen).length) return [oneShot];
    const ordered = [...rows.entries()];
    if (spec.reverse) ordered.reverse();
    return ordered.map(([chapterId, { title, date }], index) => {
      const match = /(?:chapter|episode|issue|ch)[\s.#-]*(\d+(?:\.\d+)?)/i.exec(title) ??
        (spec.numberFromTitle ? /(\d+(?:\.\d+)?)/.exec(title) : null);
      const chapterNumber = spec.number?.(chapterId) ?? (match ? Number(match[1]) : ordered.length - index);
      return {
        ...common,
        chapterId: this.idFromPath(chapterId),
        title,
        chapNum: chapterNumber,
        publishDate: date,
      };
    });
  }

  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = this.getMangaShareUrl(chapter.chapterId);
    const $ = await this.fetchDocument(url);
    const pages = this.images($, url);
    if (!pages.length) throw new Error("No image pages found for this chapter.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }

  private images($: CheerioAPI, url: string): string[] {
    const pages = new Set<string>();
    for (const [selector, attr] of this.config.pages) {
      $(selector).each((_, node) => {
        const el = $(node);
        const src = attr === "src" ? pageImage(el, url) : resolveWebUrl(el.attr(attr), url);
        if (src && (!this.config.pageIncludes || src.includes(this.config.pageIncludes))) pages.add(src);
      });
      if (pages.size) break;
    }
    return [...pages];
  }

  protected async fetchDocument(url: string): Promise<CheerioAPI> {
    const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status >= 400) throw new Error(`Page unavailable (HTTP ${response.status}).`);
    return load(Application.arrayBufferToUTF8String(data));
  }
}
