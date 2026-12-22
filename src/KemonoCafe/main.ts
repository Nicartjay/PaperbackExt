import { ContentRating } from "@paperback/types";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import {
  PublicDataClient,
  PublicDataExtension,
  PublicSeries,
  containsTitle,
} from "../utils/public-data/template";
import { resolveWebUrl } from "../utils/public-html/template";

interface YearMonth {
  year: number;
  month: number;
}

interface Period {
  year: number;
  month?: number;
}

interface ArchivePost {
  url: string;
  dateIso: string;
  dateMs: number;
  ym: YearMonth;
}

interface ArchiveChapter {
  name: string;
  posts: ArchivePost[];
}

const HTTP_PARTS = /^(https?):\/\/([^/?#]+)(\/[^?#]*)?([?][^#]*)?$/i;

const MONTHS_SHORT: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const MONTHS_LONG: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function parseUrlParts(raw: string): { scheme: string; host: string; path: string } | undefined {
  const match = HTTP_PARTS.exec(raw.trim());
  if (!match) return undefined;
  return {
    scheme: match[1].toLowerCase(),
    host: match[2].toLowerCase(),
    path: match[3] || "/",
  };
}

function siteHost(baseUrl: string): string {
  return parseUrlParts(baseUrl)?.host ?? "kemono.cafe";
}

function siteScheme(baseUrl: string): string {
  return parseUrlParts(baseUrl)?.scheme ?? "https";
}

// Stored ids are "/<subdomain>/<path>" for "https://<subdomain>.kemono.cafe/<path>"
function storedUrl(absoluteUrl: string, baseUrl: string): string {
  const parts = parseUrlParts(absoluteUrl);
  if (!parts) return "";
  const suffix = `.${siteHost(baseUrl)}`;
  const sub = parts.host.endsWith(suffix) ? parts.host.slice(0, -suffix.length) : parts.host;
  return `/${sub}${parts.path}`;
}

function comicUrl(stored: string, baseUrl: string): string {
  const normalized = stored.startsWith("/") ? stored : `/${stored}`;
  const slash = normalized.indexOf("/", 1);
  const sub = slash < 0 ? normalized.slice(1) : normalized.slice(1, slash);
  const rest = slash < 0 ? "/" : normalized.slice(slash);
  return `${siteScheme(baseUrl)}://${sub}.${siteHost(baseUrl)}${rest}`;
}

function comicHomeUrl(stored: string, baseUrl: string): string {
  const normalized = stored.startsWith("/") ? stored : `/${stored}`;
  const slash = normalized.indexOf("/", 1);
  const sub = slash < 0 ? normalized.slice(1) : normalized.slice(1, slash);
  return `${siteScheme(baseUrl)}://${sub}.${siteHost(baseUrl)}/`;
}

function parseArchiveDate(text: string): { dateIso: string; dateMs: number; ym: YearMonth } | undefined {
  const match = /^([A-Za-z]{3})\s+(\d{1,2}),\s+(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const month = MONTHS_SHORT[match[1].toLowerCase()];
  if (!month) return undefined;
  const day = Number(match[2]);
  const year = Number(match[3]);
  const dateMs = Date.UTC(year, month - 1, day);
  const dateIso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T00:00:00Z`;
  return { dateIso, dateMs, ym: { year, month } };
}

function parsePostYearMonth(text: string): YearMonth | undefined {
  const match = /^([A-Za-z]+)\s+\d{1,2},\s+(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const month = MONTHS_LONG[match[1].toLowerCase()] ?? MONTHS_SHORT[match[1].slice(0, 3).toLowerCase()];
  if (!month) return undefined;
  return { year: Number(match[2]), month };
}

function compareYm(a: YearMonth, b: YearMonth): number {
  return a.year !== b.year ? a.year - b.year : a.month - b.month;
}

function periodFirst(period: Period): YearMonth {
  return { year: period.year, month: period.month ?? 1 };
}

function periodLast(period: Period): YearMonth {
  return { year: period.year, month: period.month ?? 12 };
}

// The rest of the year a chapter starts in goes by month, later years whole
function periodNext(period: Period): Period {
  return period.month !== undefined && period.month < 12
    ? { year: period.year, month: period.month + 1 }
    : { year: period.year + 1 };
}

function listingUrl(comicHome: string, period?: Period): string {
  const path = period
    ? `${comicHome}${period.year}/${period.month !== undefined ? `${String(period.month).padStart(2, "0")}/` : ""}`
    : comicHome;
  return `${path}?post_type=comic&orderby=date&order=asc`;
}

function parseMenuEntry(entry: Cheerio<AnyNode>, pageUrl: string, baseUrl: string): PublicSeries | undefined {
  const href = resolveWebUrl(entry.attr("href"), pageUrl);
  const id = storedUrl(href, baseUrl);
  const title = entry.find(".menu-comic-title").first().text().trim();
  if (!id || !title) return undefined;
  const author = entry.find(".menu-comic-author").first().text().trim() || undefined;
  // The menu groups comics under a genre heading, and retired ones under "Archived"
  const heading = entry.parent().prev().text().trim();
  const adultChip = entry.find(".adult-chip").first().text().trim();
  const genres = [
    ...(heading && heading !== "Archived" ? [heading] : []),
    ...(adultChip ? [adultChip] : []),
  ];
  const img = entry.find("img").first();
  const cover = resolveWebUrl(img.attr("src") || img.attr("data-src"), pageUrl) || undefined;
  return {
    id,
    title,
    author,
    artist: author,
    genres,
    cover,
    sharePath: href,
  };
}

function parseArchiveChapters($: CheerioAPI, archiveUrl: string): ArchiveChapter[] {
  return $(".comic-archive-chapter-wrap")
    .toArray()
    .flatMap((node) => {
      const wrap = $(node);
      const name = wrap.find(".comic-archive-chapter").first().text().trim();
      const posts: ArchivePost[] = wrap
        .find(".comic-list")
        .toArray()
        .flatMap((postNode) => {
          const post = $(postNode);
          const url = resolveWebUrl(post.find(".comic-archive-title a").first().attr("href"), archiveUrl);
          const date = parseArchiveDate(post.find(".comic-archive-date").first().text());
          return url && date ? [{ url, ...date }] : [];
        });
      return posts.length ? [{ name: name || "Chapter", posts }] : [];
    });
}

// Only the comic subdomains carry the comic menu, so read it from the first comic the front page links
async function fetchComics(c: PublicDataClient): Promise<PublicSeries[]> {
  const hostSuffix = `.${siteHost(c.baseUrl)}`;
  const home = await c.html(c.baseUrl);
  const firstSubdomain = home("section.comic_list a[href]")
    .toArray()
    .map((node) => resolveWebUrl(home(node).attr("href"), `${c.baseUrl}/`))
    .find((url) => {
      const host = parseUrlParts(url)?.host;
      return host !== undefined && host.endsWith(hostSuffix);
    });
  if (!firstSubdomain) return [];
  const doc = await c.html(firstSubdomain);
  return doc("nav.menu-content a.menu-comic")
    .toArray()
    .flatMap((node) => {
      const entry = parseMenuEntry(doc(node), firstSubdomain, c.baseUrl);
      return entry ? [entry] : [];
    });
}

async function nextPostMonth(c: PublicDataClient, postUrl: string): Promise<YearMonth | undefined> {
  const doc = await c.html(postUrl);
  const nextHref = resolveWebUrl(doc("a.comic-nav-next").first().attr("href"), postUrl);
  if (!nextHref) return undefined;
  const nextDoc = await c.html(nextHref);
  return parsePostYearMonth(nextDoc("span.date").first().text());
}

export const KemonoCafe = new PublicDataExtension({
  name: "Kemono Café",
  baseUrl: "https://kemono.cafe",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  rateLimit: { numberOfRequests: 2, bufferInterval: 1 },
  sharePath: (id) => comicUrl(id, "https://kemono.cafe"),
  async list(c, _page, _order, query) {
    const comics = await fetchComics(c);
    return {
      items: comics.filter((comic) => containsTitle(query, comic.title, comic.author)),
    };
  },
  async details(c, id) {
    const home = comicHomeUrl(id, c.baseUrl);
    const homeHost = parseUrlParts(home)?.host;
    const archiveUrl = `${home}archive/`;
    const $ = await c.html(archiveUrl);
    const entryNode = $("nav.menu-content a.menu-comic")
      .toArray()
      .find((node) => {
        const href = resolveWebUrl($(node).attr("href"), archiveUrl);
        return parseUrlParts(href)?.host === homeHost;
      });
    const synopsis = $('meta[name="description"]').attr("content")?.trim() ?? "";
    if (entryNode) {
      const entry = parseMenuEntry($(entryNode), archiveUrl, c.baseUrl);
      if (entry) return { ...entry, id, synopsis, sharePath: home };
    }
    const fallbackTitle =
      $('meta[property="og:title"]').attr("content")?.trim() ||
      $("title").first().text().trim() ||
      homeHost?.split(".")[0] ||
      id;
    return {
      id,
      title: fallbackTitle,
      synopsis,
      cover: $('meta[property="og:image"]').attr("content")?.trim() || undefined,
      sharePath: home,
    };
  },
  async chapters(c, id) {
    const home = comicHomeUrl(id, c.baseUrl);
    const archiveUrl = `${home}archive/`;
    const $ = await c.html(archiveUrl);
    const archived = parseArchiveChapters($, archiveUrl);
    if (!archived.length) {
      return [{ id: storedUrl(`${home}comic/`, c.baseUrl), title: "Chapter 1", number: 1 }];
    }
    // The archive lists chapters in the site's term order, which some comics never sorted; same-day ones keep it
    return archived
      .map((chapter) => ({
        id: storedUrl(chapter.posts[0].url, c.baseUrl),
        title: chapter.name,
        date: chapter.posts[0].dateIso,
        dateMs: chapter.posts[0].dateMs,
      }))
      .sort((a, b) => b.dateMs - a.dateMs)
      .map(({ id: chId, title, date }) => ({ id: chId, title, date }));
  },
  async pages(c, chapterId) {
    const start = comicUrl(chapterId, c.baseUrl);
    const home = comicHomeUrl(chapterId, c.baseUrl);
    const archiveUrl = `${home}archive/`;
    const archiveDoc = await c.html(archiveUrl);
    const archiveChapters = parseArchiveChapters(archiveDoc, archiveUrl);

    const owner = new Map<string, string>();
    for (const archived of archiveChapters) {
      const firstUrl = archived.posts[0].url;
      for (const post of archived.posts) owner.set(post.url, firstUrl);
    }

    const own = archiveChapters.find((ch) => ch.posts[0].url === start);
    const chapterless = start === `${home}comic/`;
    if (chapterless ? archiveChapters.length > 0 : !own) {
      throw new Error("Chapter not found, refresh the chapter list.");
    }

    const ownMonths = (own?.posts ?? []).map((p) => p.ym);
    const ownPosts = ownMonths.length;
    const earliest = archiveChapters.reduce<ArchiveChapter | undefined>(
      (min, ch) => (!min || ch.posts[0].dateMs < min.posts[0].dateMs ? ch : min),
      undefined,
    );
    // The first chapter reads from the comic's first post, so it also takes the untagged posts before it
    const isFirst = chapterless || (own !== undefined && earliest === own);
    let period: Period | undefined = isFirst ? undefined : { year: ownMonths[0].year, month: ownMonths[0].month };
    let url: string | undefined = listingUrl(home, period);
    let current: string | undefined = isFirst ? start : undefined;
    let seen = 0;
    let lastPost: string | undefined;
    const visited = new Set<string>();
    const pages: string[] = [];

    const now = new Date();
    const currentYm: YearMonth = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };

    while (url && !visited.has(url) && visited.size < 150) {
      visited.add(url);
      const $ = await c.html(url);
      const articles = $("article.type-comic").toArray();
      for (const node of articles) {
        const article = $(node);
        const post = resolveWebUrl(article.find(".entry-title a").first().attr("href"), url);
        if (!post) continue;
        lastPost = post;
        const postOwner = owner.get(post);
        if (postOwner !== undefined) current = postOwner;
        if (current === start) {
          const img = article.find("img.wp-post-image").first();
          const src = resolveWebUrl(img.attr("src") || img.attr("data-src"), url);
          if (src) pages.push(src);
          if (postOwner === start) seen++;
        } else if (seen === ownPosts) {
          return pages;
        }
      }

      const next: string | undefined = resolveWebUrl($("a.next.page-numbers").first().attr("href"), url) || undefined;
      const nextOwnMonth = seen > 0 ? ownMonths[seen] : undefined;
      if (!period) {
        url = next;
      } else if (current !== start && nextOwnMonth && compareYm(nextOwnMonth, periodLast(period)) > 0) {
        // Posts of this chapter tagged further on, past other chapters' posts
        period = { year: nextOwnMonth.year, month: nextOwnMonth.month };
        url = listingUrl(home, period);
      } else if (next) {
        url = next;
      } else if (current !== start) {
        url = undefined;
      } else {
        // A period without posts is a break: go on from the month of the post after the last one read
        const candidate =
          articles.length === 0 && lastPost
            ? await nextPostMonth(c, lastPost)
            : periodNext(period);
        if (
          candidate &&
          compareYm(periodFirst(candidate), periodLast(period)) > 0 &&
          compareYm(periodFirst(candidate), currentYm) <= 0
        ) {
          period = candidate;
          url = listingUrl(home, period);
        } else {
          url = undefined;
        }
      }
    }

    return pages;
  },
});
