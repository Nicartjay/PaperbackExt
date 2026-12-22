import { ContentRating } from "@paperback/types";
import {
  PublicDataExtension,
  queryString,
  segment,
} from "../utils/public-data/template";

interface BrowseDto {
  results: { title: string; slug: string; cover_image?: string | null }[];
  totalCount: number;
  page: number;
}

interface GenreDto {
  slug: string;
  name: string;
}

interface ChapterDto {
  chapter_number: number;
  title: string;
  group?: string | null;
  created_at?: string | null;
  release_date?: string | null;
}

interface MangaPageDto {
  manga: {
    title: string;
    slug: string;
    author?: string | null;
    artist?: string | null;
    status?: string | null;
    type?: string | null;
    cover_image?: string | null;
    genres?: GenreDto[] | null;
    alternative_titles?: string[] | null;
  };
  chapters: ChapterDto[];
  jsonLd?: string | null;
}

interface LdJsonDto {
  "@graph"?: { "@type"?: string; description?: string }[];
}

interface ReaderPropsDto {
  chapter: { pages: { enc: string }[] };
}

const PAGE_SIZE = 60;

export const Komix = new PublicDataExtension({
  name: "Komix",
  baseUrl: "https://komix.to",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/title/${segment(id)}`,
  async list(client, page, order, q) {
    const sort = order === "latest" ? "date" : undefined;
    const path = `/api/page-data/browse${queryString({
      q: q || undefined,
      sort,
      page: page > 1 ? page : undefined,
    })}`;
    const data = await client.json<BrowseDto>(path);
    return {
      items: (data.results ?? []).map((item) => ({
        id: item.slug,
        title: item.title.trim(),
        cover: item.cover_image,
      })),
      next: data.page * PAGE_SIZE < data.totalCount,
    };
  },
  async details(client, id) {
    const data = await client.cachedJson<MangaPageDto>(
      `/api/page-data/title/${segment(id)}`,
    );
    let synopsis: string | undefined;
    if (data.jsonLd) {
      try {
        const ld = JSON.parse(data.jsonLd) as LdJsonDto;
        synopsis = ld["@graph"]?.find((n) => n["@type"] === "Book")?.description?.trim();
      } catch {
        synopsis = undefined;
      }
    }
    const manga = data.manga;
    const typeLabel = manga.type
      ? manga.type.charAt(0).toUpperCase() + manga.type.slice(1)
      : undefined;
    return {
      id: manga.slug,
      title: manga.title.trim(),
      cover: manga.cover_image,
      author: manga.author,
      artist: manga.artist,
      synopsis,
      status: manga.status,
      altTitles: manga.alternative_titles ?? [],
      genres: [typeLabel, ...(manga.genres ?? []).map((g) => g.name)],
    };
  },
  async chapters(client, id) {
    const data = await client.cachedJson<MangaPageDto>(
      `/api/page-data/title/${segment(id)}`,
    );
    const slug = data.manga.slug;
    return (data.chapters ?? []).map((ch) => {
      const num = String(ch.chapter_number).replace(/\.0$/, "");
      const groupParam = ch.group
        ? `?group=${encodeURIComponent(ch.group)}`
        : "";
      return {
        id: `/title/${segment(slug)}/chapter/${encodeURIComponent(num)}${groupParam}`,
        number: ch.chapter_number,
        title: ch.title,
        group: ch.group && ch.group !== "(none)" ? ch.group : undefined,
        date: ch.release_date || ch.created_at,
      };
    });
  },
  async pages(client, chapterId) {
    const reader = await client.next<ReaderPropsDto>(
      chapterId,
      (obj) =>
        typeof obj.chapter === "object" &&
        obj.chapter !== null &&
        "pages" in obj.chapter &&
        "manga" in obj,
      false,
    );
    return (reader.chapter.pages ?? [])
      .filter((p) => Boolean(p?.enc))
      .map((p) => `/api/images?t=${encodeURIComponent(p.enc)}`);
  },
});
