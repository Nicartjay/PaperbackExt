import { ContentRating } from "@paperback/types";
import {
  PublicDataClient,
  PublicDataExtension,
  PublicSeries,
  queryString,
  segment,
} from "../utils/public-data/template";

const INSTALL_ID_KEY = "topmanga.installId";

interface CardDto {
  slug: string;
  title: string;
  cover?: string | null;
}

interface ListDto {
  items: CardDto[];
  hasNext: boolean;
}

interface ChapterDto {
  number: string;
  name: string;
  publishedAt: number;
}

interface SeriesDto {
  slug: string;
  title: string;
  cover?: string | null;
  status?: string;
  lastChapter?: string | null;
  altTitles?: string[];
  description?: string;
  type?: string | null;
  genres?: string[];
  authors?: string[];
  releaseYear?: number | null;
  completedYear?: number | null;
  rating?: { avg: number; count: number };
  chapterCount?: number;
  lastAt?: number;
  chapters?: ChapterDto[];
}

interface PagesDto {
  pages: string[];
}

function generateUuidV4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getInstallId(): string {
  const existing = Application.getState(INSTALL_ID_KEY);
  if (typeof existing === "string" && existing.trim().length > 0) {
    return existing.trim();
  }
  const id = generateUuidV4();
  Application.setState(id, INSTALL_ID_KEY);
  return id;
}

function installHeaders(referer?: string): Record<string, string> {
  return {
    "x-app-install": getInstallId(),
    ...(referer ? { referer } : {}),
  };
}

function toGenreName(slug: string): string {
  return slug
    .split("-")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

function formatDate(epochMillis: number): string {
  const date = new Date(epochMillis);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toISOString().slice(0, 10);
}

const seriesCache = new Map<string, { until: number; value: Promise<SeriesDto> }>();

async function fetchJson<T>(
  client: PublicDataClient,
  path: string,
  referer?: string,
): Promise<T> {
  const { body } = await client.request(
    path,
    "application/json",
    undefined,
    installHeaders(referer),
  );
  return JSON.parse(body) as T;
}

async function fetchSeries(
  client: PublicDataClient,
  slug: string,
): Promise<SeriesDto> {
  const key = `${client.baseUrl}/api/app/v1/series/${segment(slug)}`;
  const cached = seriesCache.get(key);
  if (cached && cached.until > Date.now()) {
    return cached.value;
  }
  if (seriesCache.size >= 128) {
    const oldest = seriesCache.keys().next().value;
    if (oldest !== undefined) seriesCache.delete(oldest);
  }
  const value = fetchJson<SeriesDto>(client, key);
  seriesCache.set(key, { until: Date.now() + 30_000, value });
  try {
    return await value;
  } catch (error) {
    if (seriesCache.get(key)?.value === value) seriesCache.delete(key);
    throw error;
  }
}

function toSeries(series: SeriesDto): PublicSeries {
  const metaParts: string[] = [];
  if (series.rating && series.rating.avg > 0) {
    const votes = series.rating.count > 0 ? ` (${series.rating.count} votes)` : "";
    metaParts.push(`Rating: ${series.rating.avg.toFixed(2)}/5${votes}`);
  }
  if (series.chapterCount && series.chapterCount > 0) {
    metaParts.push(`${series.chapterCount} chapters`);
  }
  if (
    series.releaseYear &&
    series.completedYear &&
    series.completedYear !== series.releaseYear
  ) {
    metaParts.push(`${series.releaseYear}-${series.completedYear}`);
  } else if (series.releaseYear) {
    metaParts.push(`${series.releaseYear}`);
  }
  if (series.lastChapter) {
    metaParts.push(`Latest: Chapter ${series.lastChapter}`);
  }
  if (series.lastAt && series.lastAt > 0) {
    const formatted = formatDate(series.lastAt);
    if (formatted) metaParts.push(formatted);
  }

  const synopsis = [metaParts.join(" · "), series.description?.trim() ?? ""]
    .filter(Boolean)
    .join("\n\n");

  const typeLabel = series.type
    ? series.type[0].toUpperCase() + series.type.slice(1)
    : undefined;

  return {
    id: series.slug,
    title: series.title,
    cover: series.cover,
    status: series.status,
    author: series.authors?.join(", ") || undefined,
    altTitles: series.altTitles,
    synopsis,
    genres: [
      ...(typeLabel ? [typeLabel] : []),
      ...(series.genres ?? []).map(toGenreName),
    ],
  };
}

export const TopManga = new PublicDataExtension({
  name: "TopManga",
  baseUrl: "https://topmanga.world",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  // Stay under /api/app/ (3 req/s) and chapter read (12/min per install id) limits.
  rateLimit: { numberOfRequests: 3, bufferInterval: 1 },
  sharePath: (id) => `/manga/${segment(id)}`,
  async list(client, page, order, query) {
    const apiBase = `${client.baseUrl}/api/app/v1`;
    const url =
      order === "search" && query
        ? `${apiBase}/search${queryString({ q: query, page })}`
        : `${apiBase}/list${queryString({
            sort: order === "latest" ? "latest" : "popular",
            page,
          })}`;
    const result = await fetchJson<ListDto>(client, url);
    return {
      items: (result.items ?? []).map((item) => ({
        id: item.slug,
        title: item.title,
        cover: item.cover,
      })),
      next: result.hasNext,
    };
  },
  async details(client, id) {
    return toSeries(await fetchSeries(client, id));
  },
  async chapters(client, id) {
    const series = await fetchSeries(client, id);
    return (series.chapters ?? []).map((chapter) => ({
      id: `${series.slug}/${chapter.number}`,
      number: chapter.number,
      title: chapter.name,
      date: chapter.publishedAt,
    }));
  },
  async pages(client, chapterId, mangaId) {
    const slash = chapterId.indexOf("/");
    const slug = slash >= 0 ? chapterId.slice(0, slash) : mangaId;
    const number = slash >= 0 ? chapterId.slice(slash + 1) : chapterId;
    const chapterUrl = `${client.baseUrl}/manga/${segment(slug)}/chapter-${number.replace(/\./g, "-")}`;
    const result = await fetchJson<PagesDto>(
      client,
      `${client.baseUrl}/api/app/v1/series/${segment(slug)}/${segment(number)}`,
      chapterUrl,
    );
    return result.pages ?? [];
  },
});
