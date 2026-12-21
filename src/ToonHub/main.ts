import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle, segment } from "../utils/public-data/template";

type Episode = { slug: string; title?: string; episodeName?: string; episodeNumber?: number; accessType?: string; comingSoon?: boolean;
  scheduledPublishAt?: string; createdAt?: string };
type Series = { slug: string; title: string; description?: string; status?: string; genres?: { name: string }[];
  images?: { kind: string; size: string; url: string }[]; episodes?: Episode[] };
const card = (s: Series) => ({ id: s.slug, title: s.title, cover: s.images?.find((image) => image.kind === "thumbnail" && image.size === "original")?.url,
  synopsis: s.description, status: s.status, genres: s.genres?.map((genre) => genre.name),
});
const details = (client: PublicDataClient, id: string) => client.next<Series>(`/comics/${segment(id)}/`,
  (obj) => typeof obj.slug === "string" && Array.isArray(obj.episodes));

export const ToonHub = new PublicDataExtension({
  name: "Toon Hub",
  baseUrl: "https://toon-hub.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => `/comics/${segment(id)}/`,
  async list(client, _page, order, q) {
    const path = order === "popular" ? "/popular/" : order === "latest" ? "/new/" : "/comics/";
    const result = await client.next<{ data: Series[] }>(path, (obj) => Array.isArray(obj.data) && "totalPages" in obj);
    return { items: result.data.filter((s) => containsTitle(q, s.title)).map(card) };
  },
  async details(client, id) { return card(await details(client, id)); },
  async chapters(client, id) {
    const { episodes } = await details(client, id);
    return [...(episodes ?? [])].reverse().map((episode) => ({
      id: episode.slug, title: [episode.title, episode.episodeName].filter(Boolean).join(": "),
      number: episode.episodeNumber, date: episode.scheduledPublishAt ?? episode.createdAt,
      locked: episode.comingSoon || episode.accessType !== "free",
    }));
  },
  async pages(client, id, series) {
    const { episodes } = await details(client, series);
    if (!episodes?.some((episode) => episode.slug === id && episode.accessType === "free" && !episode.comingSoon)) {
      throw new Error("This episode isn't available without access on the source website.");
    }
    const data = await client.next<{ panels: { index: number; url: string }[] }>(`/comics/${segment(series)}/${segment(id)}/`,
      (obj) => Array.isArray(obj.panels));
    return data.panels.sort((a, b) => a.index - b.index).map((panel) => panel.url);
  },
});
