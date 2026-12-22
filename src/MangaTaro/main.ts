import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import {
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
} from "../utils/public-data/template";

const PAGE_SIZE = 24;
const CHAPTER_PAGE_LIMIT = 500;
const MAX_CHAPTER_PAGES = 50;

interface SearchQueryResult {
  id: number;
  slug: string;
  title: string;
  thumbnail: string;
  type: string;
  description: string;
  status: string;
}

interface SearchQueryResponse {
  results: SearchQueryResult[];
}

interface BrowseManga {
  id: string;
  url: string;
  title: string;
  cover: string;
  type: string;
  description: string;
  status: string;
}

interface TermDto {
  name: string;
  taxonomy: string;
}

interface MangaDetailsDto {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  type: string;
  _embedded?: {
    "wp:featuredmedia"?: { source_url?: string }[];
    "wp:term"?: TermDto[][];
  };
}

interface ChapterDto {
  url: string;
  chapter: string;
  title?: string | null;
  date: string;
  group_name?: string | null;
  language: string;
}

interface ChapterListDto {
  chapters: ChapterDto[];
  has_more?: boolean;
}

interface PagesDto {
  images: string[];
}

const statusById = new Map<string, string>();
let serverTimeOffsetMs = 0;

function rememberStatus(id: string, status: string | undefined): void {
  if (!status) return;
  if (statusById.size >= 500) {
    const oldest = statusById.keys().next().value;
    if (oldest !== undefined) statusById.delete(oldest);
  }
  statusById.set(id, status);
}

function unescapeHtml(input: string): string {
  let decoded = input;
  for (let i = 0; i < 4; i++) {
    const next = load(decoded).text();
    if (next === decoded) break;
    decoded = next;
  }
  return decoded;
}

function extractSlug(rawUrl: string): string {
  const path = rawUrl
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/[?#].*$/, "")
    .split("/")
    .filter(Boolean);
  if ((path.length === 2 && path[0] === "manga") || (path.length === 3 && path[0] === "read")) {
    return path[1];
  }
  return path[path.length - 1] ?? "";
}

function parseMangaId(composite: string): { id: string; slug: string } {
  const slash = composite.indexOf("/");
  if (slash >= 0) {
    return {
      id: composite.slice(0, slash),
      slug: composite.slice(slash + 1),
    };
  }
  return { id: composite, slug: composite };
}

function formatUtcHour(epochSec: number): string {
  const iso = new Date(epochSec * 1000).toISOString();
  // YYYY-MM-DDTHH:mm:ss.sssZ -> YYYYMMDDHH
  return iso.slice(0, 4) + iso.slice(5, 7) + iso.slice(8, 10) + iso.slice(11, 13);
}

function parseRelativeDate(raw: string): number | undefined {
  const match = /^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i.exec(
    raw.trim(),
  );
  if (!match) {
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const msPerUnit: Record<string, number> = {
    second: 1000,
    minute: 60_000,
    hour: 3_600_000,
    day: 86_400_000,
    week: 604_800_000,
    month: 30 * 86_400_000,
    year: 365 * 86_400_000,
  };
  return Date.now() - amount * (msPerUnit[unit] ?? 0);
}

function md5(input: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      i++;
      const cp =
        0x10000 + (((code & 0x3ff) << 10) | (input.charCodeAt(i) & 0x3ff));
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }

  const rotl = (x: number, c: number): number => (x << c) | (x >>> (32 - c));
  const add = (a: number, b: number): number => (a + b) | 0;

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = [
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a,
    0xa8304613, 0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be,
    0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821, 0xf61e2562, 0xc040b340,
    0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8,
    0x676f02d9, 0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c,
    0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa,
    0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92,
    0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1,
    0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ];

  const msg = bytes.slice();
  const totalBits = msg.length * 8;
  const lowBits = totalBits >>> 0;
  const highBits = Math.floor(totalBits / 0x100000000) >>> 0;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  for (let i = 0; i < 4; i++) {
    msg.push((lowBits >>> (8 * i)) & 0xff);
  }
  for (let i = 0; i < 4; i++) {
    msg.push((highBits >>> (8 * i)) & 0xff);
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let chunk = 0; chunk < msg.length; chunk += 64) {
    const M: number[] = [];
    for (let i = 0; i < 16; i++) {
      const j = chunk + i * 4;
      M[i] =
        msg[j] |
        (msg[j + 1] << 8) |
        (msg[j + 2] << 16) |
        (msg[j + 3] << 24);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = add(add(add(F, A), K[i]), M[g]);
      A = D;
      D = C;
      C = B;
      B = add(B, rotl(F, s[i]));
    }

    a0 = add(a0, A);
    b0 = add(b0, B);
    c0 = add(c0, C);
    d0 = add(d0, D);
  }

  const toHex = (n: number): string => {
    let hex = "";
    for (let i = 0; i < 4; i++) {
      hex += ((n >>> (8 * i)) & 0xff).toString(16).padStart(2, "0");
    }
    return hex;
  };
  return toHex(a0) + toHex(b0) + toHex(c0) + toHex(d0);
}

function buildChapterListUrl(
  baseUrl: string,
  mangaId: string,
  offset: number,
): string {
  const epochSec = Math.floor((Date.now() + serverTimeOffsetMs) / 1000);
  const token = md5(`${epochSec}mng_ch_${formatUtcHour(epochSec)}`).slice(0, 16);
  return (
    `${baseUrl}/auth/manga-chapters` +
    queryString({
      manga_id: mangaId,
      offset,
      limit: CHAPTER_PAGE_LIMIT,
      order: "DESC",
      _t: token,
      _ts: epochSec,
    })
  );
}

function getHeaderCaseInsensitive(
  headers: Record<string, string>,
  name: string,
): string | undefined {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) return value;
  }
  return undefined;
}

async function fetchChapterPage(
  client: PublicDataClient,
  mangaId: string,
  offset: number,
): Promise<ChapterListDto> {
  const requestOnce = async () =>
    Application.scheduleRequest({
      url: buildChapterListUrl(client.baseUrl, mangaId, offset),
      method: "GET",
      headers: { accept: "application/json" },
    });

  let [response, data] = await requestOnce();
  // The chapter timestamp signature is checked against the server clock;
  // synchronize with the server Date header if a skewed device clock hits 403.
  if (response.status === 403) {
    const serverDate = getHeaderCaseInsensitive(response.headers ?? {}, "date");
    const parsed = serverDate ? Date.parse(serverDate) : NaN;
    if (!Number.isNaN(parsed)) {
      serverTimeOffsetMs = parsed - Date.now();
      [response, data] = await requestOnce();
    }
  }
  if (response.status >= 400) {
    throw new Error(`Source returned HTTP ${response.status}.`);
  }
  return JSON.parse(Application.arrayBufferToUTF8String(data)) as ChapterListDto;
}

function embeddedTerms(
  details: MangaDetailsDto,
  taxonomy: string,
): string[] {
  const groups = details._embedded?.["wp:term"] ?? [];
  const group = groups.find((list) => list[0]?.taxonomy === taxonomy) ?? [];
  return group.map((term) => term.name);
}

const PLACEHOLDERS = new Set(["", "N/A", "—"]);

export const MangaTaro = new PublicDataExtension({
  name: "MangaTaro",
  baseUrl: "https://mangataro.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (composite) => `/manga/${segment(parseMangaId(composite).slug)}`,
  async list(client, page, order, query) {
    if (order === "search" && query) {
      const result = await client.json<SearchQueryResponse>("/auth/search", {
        query,
        limit: 25,
      });
      const items = (result.results ?? [])
        .filter((item) => item.type !== "Novel" && item.slug)
        .map((item) => {
          const id = String(item.id);
          rememberStatus(id, item.status);
          return {
            id: `${id}/${item.slug}`,
            title: unescapeHtml(item.title),
            cover: item.thumbnail,
            synopsis: unescapeHtml(item.description ?? ""),
            status: item.status,
            sharePath: `/manga/${segment(item.slug)}`,
          };
        });
      return { items, next: false };
    }

    const sort = order === "latest" ? "post_desc" : "popular_desc";
    const rows = await client.json<BrowseManga[]>("/wp-json/manga/v1/load", {
      page,
      search: "",
      years: "[]",
      genres: "[]",
      types: "[]",
      statuses: "[]",
      sort,
      genreMatchMode: "any",
    });

    const items = rows
      .filter((row) => row.type !== "Novel" && row.url.trim().length > 0)
      .map((row) => {
        const slug = extractSlug(row.url);
        rememberStatus(row.id, row.status);
        return {
          id: `${row.id}/${slug}`,
          title: unescapeHtml(row.title),
          cover: row.cover,
          synopsis: unescapeHtml(row.description ?? ""),
          status: row.status,
          sharePath: `/manga/${segment(slug)}`,
        };
      });

    return { items, next: rows.length === PAGE_SIZE };
  },
  async details(client, composite) {
    const { id } = parseMangaId(composite);
    const data = await client.json<MangaDetailsDto>(
      `/wp-json/wp/v2/manga/${segment(id)}?_embed`,
    );
    const tags = embeddedTerms(data, "post_tag");
    const genres = [...tags];
    if (
      data.type &&
      !["Manhwa", "Manhua", "Manga"].some((t) => genres.includes(t))
    ) {
      genres.push(data.type);
    }
    const authors = embeddedTerms(data, "manga_author");
    const fullId = `${data.id}/${data.slug}`;
    return {
      id: fullId,
      title: unescapeHtml(data.title.rendered),
      cover: data._embedded?.["wp:featuredmedia"]?.[0]?.source_url,
      synopsis: unescapeHtml(data.content.rendered),
      genres,
      author: authors.join(", ") || undefined,
      status: statusById.get(String(data.id)) ?? statusById.get(id),
      sharePath: `/manga/${segment(data.slug)}`,
    };
  },
  async chapters(client, composite) {
    const { id } = parseMangaId(composite);
    const all: ChapterDto[] = [];
    for (let i = 0; i < MAX_CHAPTER_PAGES; i++) {
      const page = await fetchChapterPage(client, id, all.length);
      all.push(...(page.chapters ?? []));
      if (!page.has_more || !page.chapters?.length) break;
    }

    return all
      .filter((chapter) => chapter.language.toLowerCase() === "en")
      .map((chapter) => {
        const cleanTitle = chapter.title?.trim() ?? "";
        const name =
          cleanTitle && !PLACEHOLDERS.has(cleanTitle)
            ? `Chapter ${chapter.chapter}: ${unescapeHtml(cleanTitle)}`
            : `Chapter ${chapter.chapter}`;
        const rawGroup = chapter.group_name?.trim() ?? "";
        const group =
          rawGroup && !PLACEHOLDERS.has(rawGroup) ? rawGroup : undefined;
        const cleanPath = chapter.url
          .replace(/^https?:\/\/[^/]+/i, "")
          .replace(/^\/+|\/+$/g, "");
        return {
          id: cleanPath,
          number: chapter.chapter,
          title: name,
          date: parseRelativeDate(chapter.date),
          group,
        };
      });
  },
  async pages(client, chapterId) {
    const lastSegment = chapterId.replace(/\/+$/, "").split("/").pop() ?? "";
    const dash = lastSegment.lastIndexOf("-");
    const numericId = dash >= 0 ? lastSegment.slice(dash + 1) : lastSegment;
    const result = await client.json<PagesDto>(
      `/auth/chapter-content${queryString({ chapter_id: numericId })}`,
    );
    return result.images ?? [];
  },
});
