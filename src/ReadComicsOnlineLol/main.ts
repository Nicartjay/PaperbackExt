import {
  Chapter,
  ChapterDetails,
  ContentRating,
  DiscoverSection,
  DiscoverSectionItem,
  Metadata,
  PagedResults,
  SearchQuery,
  SearchResultItem,
  SourceManga,
} from "@paperback/types";
import type { CheerioAPI } from "cheerio";
import { findRscObject } from "../utils/nextjs-rsc/flight";
import { PublicHtmlExtension } from "../utils/public-html/template";

interface Comic {
  slug: string;
  title: string;
  cover?: string;
  status?: string;
  views?: number;
}

interface Issue {
  slug: string;
  title: string;
  releaseDate?: string;
}

interface SeriesSchema {
  "@type"?: string;
  name?: string;
  image?: string;
  description?: string;
  author?: { name?: string };
  illustrator?: { name?: string };
  genre?: string[];
}

const LIMIT = 20;

function flight($: CheerioAPI): string {
  return $("script").map((_, el) => {
    const json = /^\s*self\.__next_f\.push\((\[[\s\S]*\])\);?\s*$/.exec($(el).text())?.[1];
    if (!json) return "";
    try {
      const row: unknown = JSON.parse(json);
      if (Array.isArray(row) && row[0] === 1 && typeof row[1] === "string") return row[1];
    } catch {
      // Ignore non-model scripts.
    }
    return "";
  }).get().join("");
}

class ReadComicsOnlineLolExtension extends PublicHtmlExtension {
  private catalogue?: { items: Comic[]; expires: number };

  constructor() {
    super({
      name: "ReadComicsOnline.lol",
      baseUrl: "https://readcomicsonline.lol",
      contentRating: ContentRating.EVERYONE,
      langCode: "🇬🇧",
      list: { path: () => "/comics", card: "a[href^='/comic/']", link: "a", latest: true },
      pages: [],
    });
  }

  private webUrl(path: string | undefined): string {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (path.startsWith("//")) return `https:${path}`;
    return /^[a-z][\w+.-]*:/i.test(path) ? "" : this.getMangaShareUrl(path);
  }

  private toItem(comic: Comic): SearchResultItem {
    return {
      mangaId: `/comic/${encodeURIComponent(comic.slug)}`,
      title: comic.title,
      imageUrl: this.webUrl(comic.cover) || this.getMangaShareUrl("/favicon.ico"),
    };
  }

  private async getCatalogue(): Promise<Comic[]> {
    if (this.catalogue && Date.now() < this.catalogue.expires) return this.catalogue.items;
    const $ = await this.fetchDocument(this.getMangaShareUrl("/comics"));
    const comics = findRscObject(flight($), (obj) => Array.isArray(obj.comics))?.comics as Comic[] | undefined;
    if (!comics) throw new Error("Could not load the comics catalog.");
    const items = comics.filter((comic) => comic?.slug && comic.title);
    this.catalogue = { items, expires: Date.now() + 5 * 60_000 };
    return items;
  }

  override async getDiscoverSectionItems(section: DiscoverSection, metadata: Metadata | undefined):
    Promise<PagedResults<DiscoverSectionItem>> {
    let comics: Comic[];
    let next: Metadata | undefined;
    if (section.id === "latest") {
      const page = (metadata as { page?: number } | undefined)?.page ?? 1;
      const url = this.getMangaShareUrl(`/api/comics/browse?tab=latest&offset=${(page - 1) * LIMIT}&limit=${LIMIT}`);
      const [response, data] = await Application.scheduleRequest({ url, method: "GET" });
      if (response.status >= 400) throw new Error(`Catalog unavailable (HTTP ${response.status}).`);
      const result = JSON.parse(Application.arrayBufferToUTF8String(data)) as { comics: Comic[]; hasMore: boolean };
      comics = result.comics;
      if (result.hasMore && comics.length) next = { page: page + 1 };
    } else {
      comics = [...await this.getCatalogue()].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
    }
    return {
      items: comics.filter((comic) => comic?.slug && comic.title).map((comic) => {
        const { mangaId, title, imageUrl } = this.toItem(comic);
        return { type: "simpleCarouselItem", mangaId, title, imageUrl };
      }),
      metadata: next,
    };
  }

  override async getSearchResults(query: SearchQuery<Metadata>): Promise<PagedResults<SearchResultItem>> {
    const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
    const title = normalize(query.title ?? "");
    const items = (await this.getCatalogue())
      .filter((comic) => normalize(comic.title).includes(title))
      .map((comic) => this.toItem(comic));
    return { items };
  }

  override async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const shareUrl = this.getMangaShareUrl(mangaId);
    const $ = await this.fetchDocument(shareUrl);
    let series: SeriesSchema | undefined;
    for (const element of $("script[type='application/ld+json']").toArray()) {
      try {
        const schema: SeriesSchema = JSON.parse($(element).text());
        if (schema?.["@type"] === "ComicSeries") {
          series = schema;
          break;
        }
      } catch {
        // There may be other, unrelated structured data on the page.
      }
    }
    if (!series?.name) throw new Error("Comic not found.");
    const comic = this.catalogue?.items.find((entry) => this.toItem(entry).mangaId === mangaId);
    const genres = Array.isArray(series.genre) ? series.genre : [];
    return {
      mangaId,
      mangaInfo: {
        primaryTitle: series.name,
        secondaryTitles: [],
        synopsis: series.description ?? "",
        author: series.author?.name,
        artist: series.illustrator?.name,
        thumbnailUrl: this.webUrl(series.image ?? comic?.cover) || this.getMangaShareUrl("/favicon.ico"),
        contentRating: ContentRating.EVERYONE,
        status: comic?.status?.toLowerCase().includes("complet") ? "Completed"
          : comic?.status?.toLowerCase() === "ongoing" ? "Ongoing" : "Unknown",
        tagGroups: genres.length ? [{ id: "genres", title: "Genres", tags: genres.map((g) => ({ id: g, title: g })) }] : [],
        shareUrl,
      },
    };
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const $ = await this.fetchDocument(this.getMangaShareUrl(sourceManga.mangaId));
    const issues = findRscObject(flight($), (obj) => Array.isArray(obj.issues))?.issues as Issue[] | undefined;
    return (issues ?? []).filter((issue) => !!issue.slug).map((issue) => {
      const date = new Date(issue.releaseDate ?? "");
      return {
        chapterId: `${sourceManga.mangaId}/${encodeURIComponent(issue.slug)}`,
        title: issue.title,
        chapNum: Number(issue.slug) || 0,
        publishDate: Number.isNaN(date.getTime()) ? undefined : date,
        sourceManga,
        langCode: "🇬🇧",
      };
    });
  }

  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const $ = await this.fetchDocument(this.getMangaShareUrl(chapter.chapterId));
    const data = findRscObject(flight($), (obj) => Array.isArray(obj.pages) &&
      obj.pages.some((page) => typeof page?.url === "string"))?.pages as { url: string }[] | undefined;
    const pages = (data ?? []).map((page) => this.webUrl(page.url)).filter(Boolean);
    if (!pages.length) throw new Error("No image pages found for this issue.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const ReadComicsOnlineLol = new ReadComicsOnlineLolExtension();
