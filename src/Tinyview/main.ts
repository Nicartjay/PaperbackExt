import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, containsTitle } from "../utils/public-data/template";

type Panel = { title?: string; description?: string; image?: string; action?: string; actionType?: string; template?: string;
  datetime?: string; "show-to"?: string; inAppProducts?: unknown };
type Comic = { title: string; description?: string; panels: Panel[]; "show-to"?: string };
const cdn = (c: PublicDataClient) => c.baseUrl.replace(/^https?:\/\/(?:www\.)?/i, "https://cdn.").replace(/\/$/, "");
const get = async (c: PublicDataClient, id: string) => (await c.cachedJson<{ comics: Comic }>(`${cdn(c)}${id}/index.json`)).comics;
const allowed = (panel: Panel) => panel["show-to"] !== "subscribers-only" && panel.template !== "bonus" && !panel.inAppProducts;

export const Tinyview = new PublicDataExtension({
  name: "Tinyview",
  baseUrl: "https://tinyview.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  async list(c, _page, _order, q) {
    const { panels } = await get(c, "/tinyview/comic-series-directory");
    return { items: panels.flatMap((p) => p.title && /^\/[\w-]+\/index\.json$/.test(p.action ?? "") && containsTitle(q, p.title, p.description)
      ? [{ id: p.action!.replace(/\/index\.json$/, ""), title: p.title, cover: c.url(p.image, `${cdn(c)}/`) }] : []) };
  },
  async details(c, id) {
    const comic = await get(c, id);
    return { id, title: comic.title, synopsis: load(comic.description ?? "").root().text(),
      cover: c.url(comic.panels.find((panel) => panel.image && !panel.action && allowed(panel))?.image, `${cdn(c)}${id}/`),
    };
  },
  async chapters(c, id) {
    const { panels } = await get(c, id);
    return panels.filter((panel) => panel.action?.startsWith(`${id}/`) && panel.action.endsWith("/index.json") && !panel.actionType && allowed(panel))
      .filter((panel) => !panel.datetime || Date.parse(panel.datetime) <= Date.now())
      .sort((a, b) => (Date.parse(b.datetime ?? "") || 0) - (Date.parse(a.datetime ?? "") || 0))
      .map((panel, index, list) => ({ id: panel.action!.replace(/\/index\.json$/, ""), title: panel.title,
        date: panel.datetime, number: list.length - index,
      }));
  },
  async pages(c, id) {
    const comic = await get(c, id);
    if (comic["show-to"] === "subscribers-only") throw new Error("This comic is for subscribers on Tinyview.");
    return comic.panels.filter((panel) => !panel.action && allowed(panel)).map((panel) => c.url(panel.image, `${cdn(c)}${id}/`)).filter(Boolean);
  },
});
