import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle } from "../utils/public-data/template";
import { sameSitePath } from "../utils/public-html/template";

type Item = { href: string; lastModified?: number; time?: number; thumbSquare?: string; tags?: { type?: string; author?: string | string[];
  artist?: string | string[]; status?: string; description?: string } };
const items = async (c: PublicDataClient, href: string) => (await c.json<{ items: Item[] }>("/", { action: "get", items: { href, what: 1 } })).items;
function title(href: string) {
  const last = href.split("/").filter(Boolean).pop() ?? href;
  try { return decodeURIComponent(last); } catch { return last; }
}
const names = (value: string | string[] | undefined) => Array.isArray(value) ? value.join(", ") : value;
const series = (row: Item, c: PublicDataClient) => ({ id: sameSitePath(row.href, c.baseUrl), title: title(row.href), cover: row.thumbSquare,
  synopsis: row.tags?.description, status: row.tags?.status, genres: [row.tags?.type], author: names(row.tags?.author), artist: names(row.tags?.artist),
});

export const Bakaloli = new PublicDataExtension({
  name: "Bakaloli",
  baseUrl: "https://bakaloli.eu",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => id,
  async list(c, _page, order, q) {
    const listing = (await items(c, "/")).slice(1).filter((entry) => entry.href.endsWith("/") && containsTitle(q, title(entry.href), names(entry.tags?.author)));
    if (order === "latest") listing.sort((a, b) => (b.lastModified ?? 0) - (a.lastModified ?? 0));
    return { items: listing.map((row) => series(row, c)) };
  },
  async details(c, id) { return series((await items(c, id))[0], c); },
  async chapters(c, id) {
    const listing = await items(c, id);
    const folders = listing.slice(1).filter((entry) => entry.href.endsWith("/"));
    return folders.length ? folders.map((f) => ({ id: sameSitePath(f.href, c.baseUrl), title: title(f.href),
      number: Number(/\d+(?:\.\d+)?/.exec(title(f.href))?.[0] ?? 0), date: f.time,
    })).filter((entry) => entry.id.startsWith(id) && entry.id !== id).sort((a, b) => b.number - a.number)
      : [{ id, number: 1, title: "Oneshot", date: listing[0]?.time }];
  },
  async pages(c, id) {
    const listing = (await items(c, id)).slice(1).filter((entry) => /\.(png|jpe?g|webp|gif|avif)$/i.test(entry.href));
    return listing.sort((a, b) => title(a.href).localeCompare(title(b.href), "en", { numeric: true }))
      .flatMap((entry) => { const path = sameSitePath(entry.href, c.baseUrl); return path.startsWith(id) ? [c.url(path)] : []; });
  },
});
