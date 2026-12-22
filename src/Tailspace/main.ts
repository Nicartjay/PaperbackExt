import { ContentRating } from "@paperback/types";
import {
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
} from "../utils/public-data/template";
import { parseRouteData } from "./turbo-stream";

const BROWSE_ROUTE = "routes/pages/browse/BrowsePage";
const COMIC_ROUTE = "routes/pages/comic/ComicPage";
const PAGES_PATH = "https://pics.tailspace.com";

// Drops part markers like " - Chapter 2", " (Ch 3)" or " Vol 4: Subtitle".
const PART_SUFFIX =
  /\s*(?:[-–—:,|]\s*|\()?(?:\b(?:chapter|chap|ch|part|pt|vol|volume|issue|episode|ep|act)\b\.?\s*)+#?\d+\b.*$/i;

interface Tag {
  id: number;
  name: string;
  category?: string | null;
}

interface Artist {
  name: string;
}

interface LinkedComic {
  slug: string;
}

interface ComicPage {
  token: string;
  pageNumber: number;
  fileType?: string | null;
}

interface BrowseComic {
  id: number;
  name: string;
  slug: string;
  artistName?: string | null;
  thumbnailVersion?: number | null;
  state?: string | null;
  category?: string | null;
  isSfw?: boolean | null;
  tags?: Tag[] | null;
}

interface BrowseData {
  comicsAndAds?: unknown[];
  numberOfPages?: number;
}

interface Comic {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  category?: string | null;
  isSfw?: boolean | null;
  state?: string | null;
  thumbnailVersion?: number | null;
  artist?: Artist | null;
  additionalArtists?: Artist[] | null;
  tags?: Tag[] | null;
  pages?: ComicPage[] | null;
  published?: number | null;
  previousComic?: LinkedComic | null;
  nextComic?: LinkedComic | null;
}

interface ComicPageData {
  comic?: Comic | null;
}

interface DocNode {
  type?: string;
  text?: string;
  content?: DocNode[];
}

function seriesTitle(name: string): string {
  return name.replace(PART_SUFFIX, "").trim() || name;
}

function thumbnailUrl(id: number, version?: number | null): string {
  return `${PAGES_PATH}/comics/${id}/thumbnail-2x.webp?v=${version ?? 0}`;
}

function nodeToText(node: DocNode): string {
  const children = (node.content ?? []).map(nodeToText).join("");
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  if (node.type === "paragraph" || node.type === "heading") return `${children}\n`;
  return children;
}

function parseDescription(description: string): string {
  if (!description.startsWith("{")) return description;
  try {
    return nodeToText(JSON.parse(description) as DocNode).trim();
  } catch {
    return description;
  }
}

function buildGenres(
  categories: (string | null | undefined)[],
  sfwFlags: (boolean | null | undefined)[],
  tags: Tag[],
): string[] {
  const out = new Set<string>();
  for (const cat of categories) {
    if (cat?.trim()) out.add(cat.trim());
  }
  for (const flag of sfwFlags) {
    if (typeof flag === "boolean") out.add(flag ? "Safe-ish" : "Explicit");
  }
  for (const tag of tags) {
    if (tag?.name?.trim()) out.add(tag.name.trim());
  }
  return [...out];
}

function parseStatus(states: (string | null | undefined)[]): string | undefined {
  if (states.some((s) => s === "wip")) return "Ongoing";
  if (states.length > 0 && states.every((s) => s === "finished")) return "Completed";
  return undefined;
}

function artistList(comic: Comic): string | undefined {
  const names = [
    ...(comic.artist ? [comic.artist.name] : []),
    ...(comic.additionalArtists ?? []).map((a) => a.name),
  ].filter(Boolean);
  return names.length ? [...new Set(names)].join(", ") : undefined;
}

const comicCache = new Map<string, { until: number; value: Promise<Comic | null> }>();

async function getComic(client: PublicDataClient, slug: string): Promise<Comic | null> {
  const path = `/c/${segment(slug)}.data${queryString({ _routes: COMIC_ROUTE })}`;
  const key = `${client.baseUrl}${path}`;
  const cached = comicCache.get(key);
  if (cached && cached.until > Date.now()) return cached.value;
  if (comicCache.size >= 64) {
    const oldest = comicCache.keys().next().value;
    if (oldest !== undefined) comicCache.delete(oldest);
  }

  const value = client
    .request(path, "application/octet-stream, text/plain, */*")
    .then(({ body }) => parseRouteData<ComicPageData>(body, COMIC_ROUTE).comic ?? null);
  comicCache.set(key, { until: Date.now() + 30_000, value });
  try {
    return await value;
  } catch (error) {
    if (comicCache.get(key)?.value === value) comicCache.delete(key);
    throw error;
  }
}

// A series is a doubly-linked chain of comics via previousComic/nextComic.
async function getSeries(client: PublicDataClient, comic: Comic): Promise<Comic[]> {
  const series: Comic[] = [comic];
  const seen = new Set<number>([comic.id]);

  let previous = comic.previousComic;
  while (previous?.slug && series.length < 100) {
    const linked = await getComic(client, previous.slug);
    if (!linked || seen.has(linked.id)) break;
    seen.add(linked.id);
    series.unshift(linked);
    previous = linked.previousComic;
  }

  let next = comic.nextComic;
  while (next?.slug && series.length < 100) {
    const linked = await getComic(client, next.slug);
    if (!linked || seen.has(linked.id)) break;
    seen.add(linked.id);
    series.push(linked);
    next = linked.nextComic;
  }

  return series;
}

export const Tailspace = new PublicDataExtension({
  name: "Tailspace",
  baseUrl: "https://tailspace.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  rateLimit: { numberOfRequests: 5, bufferInterval: 1 },
  sharePath: (id) => `/c/${segment(id)}`,

  async list(client, page, order, query) {
    const trimmed = query.trim();
    const path = `/browse.data${queryString({
      _routes: BROWSE_ROUTE,
      page,
      sort: order === "popular" ? "trending" : undefined,
      search: order === "search" && trimmed ? trimmed : undefined,
    })}`;
    const { body } = await client.request(path, "application/octet-stream, text/plain, */*");
    const data = parseRouteData<BrowseData>(body, BROWSE_ROUTE);

    const items = (data.comicsAndAds ?? []).flatMap((entry) => {
      if (entry === null || typeof entry !== "object" || !("slug" in entry)) return [];
      const comic = entry as BrowseComic;
      if (!comic.slug || !comic.name) return [];
      return [
        {
          id: comic.slug,
          title: seriesTitle(comic.name),
          cover: thumbnailUrl(comic.id, comic.thumbnailVersion),
          author: comic.artistName ?? undefined,
          artist: comic.artistName ?? undefined,
          genres: buildGenres([comic.category], [comic.isSfw], comic.tags ?? []),
          status: parseStatus([comic.state]),
          sharePath: `/c/${segment(comic.slug)}`,
        },
      ];
    });

    return { items, next: page < (data.numberOfPages ?? 0) };
  },

  async details(client, id) {
    const comic = await getComic(client, id);
    if (!comic) throw new Error("Comic not found.");
    const series = await getSeries(client, comic);
    const first = series[0];
    const artists = artistList(first);
    const rawDesc = series.find((c) => c.description?.trim())?.description;

    return {
      id: first.slug,
      title: seriesTitle(first.name),
      cover: thumbnailUrl(first.id, first.thumbnailVersion),
      author: artists,
      artist: artists,
      synopsis: rawDesc ? parseDescription(rawDesc) : "",
      genres: buildGenres(
        series.map((c) => c.category),
        series.map((c) => c.isSfw),
        series.flatMap((c) => c.tags ?? []),
      ),
      status: parseStatus(series.map((c) => c.state)),
      sharePath: `/c/${segment(first.slug)}`,
    };
  },

  async chapters(client, id) {
    const comic = await getComic(client, id);
    if (!comic) throw new Error("Comic not found.");
    const series = await getSeries(client, comic);
    return series
      .map((entry, index) => ({
        id: entry.slug,
        number: index + 1,
        title: series.length === 1 ? "Chapter" : entry.name,
        date: entry.published ?? undefined,
      }))
      .reverse();
  },

  async pages(client, chapterId) {
    const comic = await getComic(client, chapterId);
    if (!comic) throw new Error("Comic not found.");
    return [...(comic.pages ?? [])]
      .sort((a, b) => a.pageNumber - b.pageNumber)
      .map((page) => `${PAGES_PATH}/comics/${comic.id}/${page.token}.${page.fileType || "jpg"}`);
  },
});
