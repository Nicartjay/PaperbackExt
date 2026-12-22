import { ContentRating } from "@paperback/types";
import type { CheerioAPI } from "cheerio";
import { findRscObject } from "../nextjs-rsc/flight";
import {
  nextModel,
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
  type PublicChapter,
  type PublicSeries,
} from "../public-data/template";

export interface ToonzConfig {
  name: string;
  baseUrl: string;
  catalogPath: string;
  types: readonly string[];
  contentRating?: ContentRating;
  langCode?: string;
}

interface ToonzChapterDto {
  chapterNumber: string;
  title?: string | null;
  slug: string;
  date?: string | null;
}

interface ToonzImageDto {
  filename: string;
}

const COMIC_ID_REGEX = /comicId[^:]*:(\d+)/;

// Next.js streams late parts of the page as hidden `div[id^="S:"]` chunks that
// client JS moves before their matching `P:` placeholder.
export function stitchStreamedSegments($: CheerioAPI): CheerioAPI {
  $('div[hidden][id^="S:"]').each((_, element) => {
    const chunk = $(element);
    const id = chunk.attr("id");
    if (!id) return;
    const placeholder = $(`[id="P:${id.slice(2)}"]`);
    if (!placeholder.length) return;
    placeholder.before(chunk.contents());
    placeholder.remove();
    chunk.remove();
  });
  return $;
}

// Toonz links /manhua/ for /manhwa/; Toonx links /comic/ for /adult/.
function mangaPath(type: string, slug: string): string {
  if (type === "manhua") return `/manhwa/${slug}`;
  if (type === "comic") return `/adult/${slug}`;
  return `/${type}/${slug}`;
}

function normalizeMangaPath(id: string): string {
  const parts = id.split("/").filter(Boolean);
  if (parts.length < 2) return `/${parts.map(segment).join("/")}`;
  return mangaPath(parts[0], segment(parts[1]));
}

function extractComicId($: CheerioAPI): string | undefined {
  let found: string | undefined;
  $("script").each((_, element) => {
    if (found) return;
    const match = COMIC_ID_REGEX.exec($(element).text());
    if (match) found = match[1];
  });
  return found;
}

function mapChapter(dto: ToonzChapterDto): PublicChapter {
  const parsed = Number.parseFloat(dto.chapterNumber);
  const hasNumber = Number.isFinite(parsed);
  const cleanNum =
    hasNumber && parsed >= 0
      ? String(parsed)
      : dto.chapterNumber;
  const rawTitle = dto.title?.trim();
  const title = rawTitle
    ? /^(?:chapter|ch\.)/i.test(rawTitle)
      ? rawTitle
      : `Chapter ${cleanNum}: ${rawTitle}`
    : `Chapter ${cleanNum}`;
  const cleanSlug = dto.slug.startsWith("chapter-")
    ? dto.slug.slice("chapter-".length)
    : dto.slug;

  return {
    id: cleanSlug,
    number: hasNumber ? parsed : undefined,
    title,
    date: dto.date ?? undefined,
  };
}

function isChapterImagesModel(obj: Record<string, unknown>): boolean {
  return (
    Array.isArray(obj.images) &&
    obj.images.length > 0 &&
    obj.images.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).filename === "string",
    )
  );
}

export function createToonzExtension(config: ToonzConfig): PublicDataExtension {
  const comicIds = new Map<string, string>();
  const allowedTypes = new Set(config.types);

  function rememberComicId(baseUrl: string, path: string, comicId: string): void {
    const key = `${baseUrl}|${path}`;
    if (comicIds.size >= 500) {
      const oldest = comicIds.keys().next().value;
      if (oldest !== undefined) comicIds.delete(oldest);
    }
    comicIds.set(key, comicId);
  }

  async function resolveComicId(client: PublicDataClient, path: string): Promise<string> {
    const cached = comicIds.get(`${client.baseUrl}|${path}`);
    if (cached) return cached;
    const $ = stitchStreamedSegments(await client.html(path));
    const comicId = extractComicId($);
    if (!comicId) throw new Error(`Could not find comic ID for ${path}.`);
    rememberComicId(client.baseUrl, path, comicId);
    return comicId;
  }

  return new PublicDataExtension({
    name: config.name,
    baseUrl: config.baseUrl,
    contentRating: config.contentRating ?? ContentRating.MATURE,
    langCode: config.langCode ?? "🇬🇧",
    latest: true,
    rateLimit: { numberOfRequests: 2, bufferInterval: 1 },
    sharePath: (id) => normalizeMangaPath(id),

    async list(client, page, order, query) {
      const trimmed = query.trim();
      const path =
        order === "search" && trimmed
          ? `/search${queryString({ q: trimmed, page })}`
          : `/${config.catalogPath}${queryString({
              sort: order === "latest" ? "latest" : "popular",
              page,
            })}`;

      const $ = stitchStreamedSegments(await client.html(path));
      const items: PublicSeries[] = [];

      $("img[data-cover]").each((_, element) => {
        const img = $(element);
        let href = img.closest("a[href]").attr("href");
        if (!href) {
          let current = img.parent();
          for (let depth = 0; depth < 6 && current.length > 0; depth++) {
            const link = current.children("a[href]").first();
            if (link.length > 0) {
              href = link.attr("href");
              break;
            }
            current = current.parent();
          }
        }
        if (!href) return;

        const resolved = client.url(href);
        if (!resolved) return;

        let parts: string[];
        try {
          parts = new URL(resolved).pathname.split("/").filter(Boolean);
        } catch {
          return;
        }
        if (parts.length < 2) return;
        if (allowedTypes.size > 0 && !allowedTypes.has(parts[0])) return;

        const id = mangaPath(parts[0], parts[1]);
        const title = img.attr("alt")?.trim() ?? "";
        if (!title) return;

        items.push({
          id,
          title,
          cover: client.url(img.attr("src")),
          sharePath: id,
        });
      });

      const next = $(`a[href*="page=${page + 1}"]`).length > 0;
      return { items, next };
    },

    async details(client, id) {
      const path = normalizeMangaPath(id);
      const $ = stitchStreamedSegments(await client.html(path));
      const comicId = extractComicId($);
      if (comicId) rememberComicId(client.baseUrl, path, comicId);

      const title =
        $("h1").first().text().trim() ||
        decodeURIComponent(path.split("/").filter(Boolean).pop() ?? id);
      const cover =
        $("img[data-cover]").first().attr("src") ??
        $("div.group img[src]").first().attr("src");
      const synopsis =
        $("div.prose").first().text().trim() ||
        $('meta[name="description"]').attr("content")?.trim() ||
        "";
      const author =
        $('a[href^="/author/"]')
          .map((_, el) => $(el).text().trim())
          .get()
          .filter(Boolean)
          .join(", ") || undefined;
      const genres = $('a[href^="/genre/"]')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean);
      const status =
        $("dt")
          .filter((_, el) => $(el).text().includes("Status"))
          .next("dd")
          .first()
          .text()
          .trim() ||
        $('span[data-slot="badge"]')
          .filter((_, el) => $(el).children("svg.lucide-clock").length > 0)
          .first()
          .text()
          .trim() ||
        undefined;

      return {
        id: path,
        title,
        cover,
        author,
        artist: author,
        synopsis,
        status,
        genres,
        sharePath: path,
      };
    },

    async chapters(client, id) {
      const path = normalizeMangaPath(id);
      const comicId = await resolveComicId(client, path);
      const data = await client.json<{ chapters?: ToonzChapterDto[] }>(
        `/api/comics/${comicId}/chapters`,
      );
      return (data.chapters ?? []).map(mapChapter);
    },

    async pages(client, chapterId, mangaId) {
      const path = `${normalizeMangaPath(mangaId)}/chapter/${segment(chapterId)}`;
      const { body } = await client.request(path, "text/x-component", undefined, {
        rsc: "1",
      });
      const model = /^\s*[0-9a-f]+:/i.test(body)
        ? findRscObject(body, isChapterImagesModel)
        : nextModel(body, isChapterImagesModel);
      const images = (model?.images as ToonzImageDto[] | undefined) ?? [];
      return images
        .map((image) => image.filename.replace(/^\/+/, ""))
        .filter(Boolean)
        .map((filename) => `/uploads/${filename}`);
    },
  });
}
