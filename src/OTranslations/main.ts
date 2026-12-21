import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle, segment } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

type Card = { slug: string; title: string; subtitle?: string; cover?: string; genres?: string[]; tags?: string[]; authors?: string[]; artists?: string[] };
const catalogue = (c: PublicDataClient) => c.cachedJson<Card[]>("/search-index.json", 300);
const series = (id: string) => `/series/${segment(id)}`;
function astro(value: unknown): unknown {
  if (Array.isArray(value)) {
    if (value.length === 1 && typeof value[0] === "number") return undefined;
    if (value.length === 2 && typeof value[0] === "number") return astro(value[1]);
    return value.map(astro);
  }
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, astro(entry)]));
  return value;
}

export const OTranslations = new PublicDataExtension({
  name: "O Translations",
  baseUrl: "https://otl.moe",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: series,
  async list(c, _page, order, q) {
    const entries = await catalogue(c);
    let orderIds: string[] = [];
    if (order === "popular") {
      const data = await c.json<{ series: { series: string }[] }>("/api/trending?window=today");
      orderIds = data.series.map((entry) => entry.series);
    } else if (order === "latest") {
      const $ = await c.html("/latest");
      orderIds = $("[data-latest-item] a[href*='/series/']").map((_, node) => $(node).attr("href")?.match(/\/series\/([^/?]+)/)?.[1] ?? "").get().filter(Boolean);
    }
    const rank = new Map(orderIds.map((value, index) => [value, index]));
    const items = entries.filter((entry) => q.toLowerCase().split(/\s+/).every((part) => containsTitle(part,
      entry.title, entry.subtitle, ...(entry.authors ?? []), ...(entry.artists ?? []), ...(entry.genres ?? []), ...(entry.tags ?? []),
    ))).sort((a, b) => (rank.get(a.slug) ?? Infinity) - (rank.get(b.slug) ?? Infinity));
    return { items: items.map((entry) => ({ id: entry.slug, title: entry.title, cover: entry.cover })) };
  },
  async details(c, id) {
    const $ = await c.html(series(id));
    const info = (label: string) => $(`dl div:has(> dt:contains(${label})) > dd`).first().text().trim();
    return { id, title: $("main h1").first().text().trim(), synopsis: $("[data-synopsis]").first().text().trim(),
      cover: pageImage($("[data-cover-open] img").first(), c.url(series(id))), author: info("Authors"), artist: info("Artists"), status: info("Status"),
      genres: $("main h1 ~ ul > li").map((_, node) => $(node).text().trim()).get(),
    };
  },
  async chapters(c, id) {
    const url = c.url(series(id));
    const $ = await c.html(url);
    return $("li[data-chapter-number]").toArray().flatMap((node) => {
      const row = $(node), path = sameSitePath(row.find("a[href]").attr("href"), url);
      return path ? [{ id: path, number: row.attr("data-chapter-number"), title: row.attr("data-chapter-title") }] : [];
    }).reverse();
  },
  async pages(c, id) {
    const $ = await c.html(id);
    const raw = $("astro-island[component-url*='/Reader']").attr("props");
    if (!raw) return [];
    const props = astro(JSON.parse(raw)) as { chapter?: { pages?: string[] } };
    return props.chapter?.pages ?? [];
  },
});
