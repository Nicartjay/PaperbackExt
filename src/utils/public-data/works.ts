import { PublicDataConfig, PublicDataExtension, PublicDataClient, PublicSeries, queryString, segment } from "./template";

type Config = Pick<PublicDataConfig, "name" | "baseUrl" | "contentRating" | "langCode"> & {
  mode: "arven" | "lux";
};
interface Genre { name_en: string }
interface Work {
  id: string;
  slug?: string;
  title: string;
  cover_url?: string;
  description?: string;
  author?: string;
  status?: string;
  genres?: Genre[];
  tags?: string[];
  alt_titles?: string[];
}
interface Episode {
  id: string;
  chapter_number: number;
  title?: string;
  created_at?: string;
  coins?: number;
  images?: string[];
}
interface Paged<T> { data: T[]; meta?: { total_pages: number } }

export function createWorksExtension(config: Config): PublicDataExtension {
  const lux = config.mode === "lux";
  const api = (client: PublicDataClient) => client.baseUrl.replace(/^https?:\/\/(?:www\.)?/i, "https://api.");
  const convert = (client: PublicDataClient, work: Work): PublicSeries => ({
    id: work.id, title: work.title, cover: client.url(work.cover_url, `${api(client)}/`),
    synopsis: work.description, author: work.author, status: work.status,
    genres: [...(work.genres ?? []).map((genre) => genre.name_en), ...(work.tags ?? [])],
    altTitles: work.alt_titles,
    sharePath: work.slug ? `/series/${segment(work.slug)}` : undefined,
  });
  return new PublicDataExtension({
    ...config, latest: true, sharePath: (id) => `/series/${segment(id)}`,
    async list(client, page, order, search) {
      const ranking = order === "popular" ? "most-read" : lux && order === "latest" ? "latest-updates" : "";
      const path = ranking ? `/works/${ranking}${queryString({ limit: order === "popular" ? 20 : 24 })}`
        : `/works${queryString({ page, limit: 24, search, sort: lux ? undefined : "updated" })}`;
      const result = await client.json<Paged<Work>>(api(client) + path);
      return { items: result.data.map((item) => convert(client, item)), next: !ranking && page < (result.meta?.total_pages ?? 1) };
    },
    async details(client, id) {
      const path = `${api(client)}/works/${segment(id)}`;
      const [work, genres, extra] = await Promise.all([
        client.cachedJson<Work>(path),
        client.cachedJson<{ data: Genre[] }>(`${path}/genres`),
        lux ? client.cachedJson<{ alternative_titles?: string[]; tags?: string[] }>(`${path}/metadata`) : undefined,
      ]);
      const series = convert(client, {
        ...work, genres: genres.data,
        alt_titles: extra?.alternative_titles ?? work.alt_titles,
        tags: extra?.tags ?? work.tags,
      });
      return series;
    },
    async chapters(client, id) {
      const chapters = await client.all(async (page) => {
        const query = queryString({ page, limit: 100, order: "desc" });
        const result = await client.json<Paged<Episode>>(`${api(client)}/works/${segment(id)}/chapters${query}`);
        return { items: result.data, next: page < (result.meta?.total_pages ?? 1) };
      }, (entry) => entry.id);
      return chapters.map((entry) => ({
        id: entry.id, number: entry.chapter_number, date: entry.created_at,
        title: entry.title ? `Chapter ${entry.chapter_number} — ${entry.title}` : undefined,
        locked: (entry.coins ?? 0) > 0,
      }));
    },
    async pages(client, id) {
      const origin = api(client);
      const chapter = await client.json<Episode>(`${origin}/chapters/${segment(id)}`);
      if ((chapter.coins ?? 0) > 0) throw new Error("This chapter is not publicly available.");
      return (chapter.images ?? []).map((path) => client.url(path, `${origin}/`));
    },
  });
}
