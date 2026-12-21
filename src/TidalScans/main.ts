import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle, segment } from "../utils/public-data/template";

type Series = {
  slug: string; title: string; updated?: string; cover: { webp: string };
  altTitles?: { text: string }[]; creators?: { name: string; native?: string; role: string }[];
  status?: string; genres?: string[]; synopsis?: string;
  chapterList?: { number: string; title?: string; published: string; groups?: string[] }[];
};
const summary = (series: Series) => ({ id: series.slug, title: series.title, cover: series.cover?.webp });
const details = (client: PublicDataClient, id: string) => client.cachedJson<Series>(`/api/v1/series/${segment(id)}.json`);

export const TidalScans = new PublicDataExtension({
  name: "Tidal Scans",
  baseUrl: "https://tidalscans.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/series/${segment(id)}/`,
  async list(client, _page, order, query) {
    if (order === "latest") {
      const { chapters } = await client.json<{ chapters: { series: Series }[] }>("/api/v1/latest.json");
      return { items: chapters.map(({ series }) => summary(series)) };
    }
    const { series } = await client.cachedJson<{ series: Series[] }>("/api/v1/series.json", 300);
    const filtered = series.filter((s) => containsTitle(query, s.title,
      ...(s.altTitles ?? []).map((item) => item.text), ...(s.creators ?? []).flatMap((creator) => [creator.name, creator.native])));
    if (order === "popular") filtered.sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""));
    return { items: filtered.map(summary) };
  },
  async details(client, id) {
    const s = await details(client, id);
    return { ...summary(s), status: s.status, synopsis: s.synopsis, genres: s.genres,
      altTitles: s.altTitles?.map((item) => item.text),
      author: s.creators?.filter((creator) => creator.role !== "art").map((creator) => creator.name).join(", "),
      artist: s.creators?.filter((creator) => creator.role === "art").map((creator) => creator.name).join(", "),
    };
  },
  async chapters(client, id) {
    const { chapterList } = await details(client, id);
    return (chapterList ?? []).map((ch) => ({ id: ch.number, number: ch.number, date: ch.published,
      title: ch.title ? `Chapter ${ch.number}: ${ch.title}` : undefined, group: ch.groups?.join(", "),
    }));
  },
  async pages(client, id, mangaId) {
    const { images } = await client.json<{ images: { src?: { webp?: Record<string, string> } }[] }>(`/api/v1/series/${segment(mangaId)}/chapters/${segment(id)}.json`);
    return images.flatMap(({ src }) => Object.entries(src?.webp ?? {}).sort(([a], [b]) => Number(b) - Number(a)).slice(0, 1).map(([, url]) => url));
  },
});
