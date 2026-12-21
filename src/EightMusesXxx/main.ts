import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, nextModel, segment } from "../utils/public-data/template";

type Comic = { slug: string; name: string; categories?: string[]; description?: string;
  pages?: { label: string; image_url: string }[]; chapters?: { slug: string; name: string }[] };
const card = (entry: Comic) => ({ id: entry.slug, title: entry.name, cover: entry.pages?.find((page) => page.label === "cover")?.image_url,
  genres: entry.categories, synopsis: entry.description,
});
const model = async (client: PublicDataClient, path: string) => (await client.next<{ comic: Comic }>(`/comics/${path}?_rsc`,
  (obj) => typeof (obj.comic as Comic | undefined)?.slug === "string", true)).comic;

export const EightMusesXxx = new PublicDataExtension({
  name: "8Muses (unoriginal)",
  baseUrl: "https://8muses.xxx",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: (id) => `/comics/${segment(id)}`,
  async list(client, page, _order, q) {
    const suffix = page > 1 ? `/page/${page}` : "";
    const path = q ? `${suffix || "/"}?s=${segment(q)}` : `/comics${suffix}`;
    const { body } = await client.request(path, "text/html");
    const items = (nextModel(body, (obj) => Array.isArray(obj.items) && obj.items.some((item) => item && "slug" in item && "name" in item))?.items as Comic[] | undefined) ?? [];
    const $ = load(body);
    return { items: items.map(card), next: $("nav.pagination a.pagination-direction[aria-disabled=false]:last-child").length > 0 };
  },
  async details(client, id) { return card(await model(client, segment(id))); },
  async chapters(client, id) {
    const { pages, chapters } = await model(client, segment(id));
    return chapters?.length ? [...chapters].reverse().map((ch) => ({ id: ch.slug, title: ch.name }))
      : pages?.some((page) => page.label === "page") ? [{ id: "full", number: 1 }] : [];
  },
  async pages(client, id, series) {
    const path = id === "full" ? segment(series) : `${segment(series)}/${segment(id)}`;
    return ((await model(client, path)).pages ?? []).filter((page) => page.label === "page").map((page) => page.image_url);
  },
});
