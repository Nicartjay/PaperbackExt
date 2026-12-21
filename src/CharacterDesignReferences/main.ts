import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, queryString } from "../utils/public-data/template";
import { sameSitePath } from "../utils/public-html/template";

type Item = { title: string; assetUrl?: string; publishOn?: number; body: string; tags?: string[]; categories?: string[] };
const item = async (c: PublicDataClient, id: string) => (await c.cachedJson<{ item: Item }>(`${id}?format=json`)).item;
const cover = (c: PublicDataClient, src?: string) => c.url(src?.replace(/\/$/, ""));
const gallery = ".sqs-block-gallery:not(:has(.sqs-gallery-block-slideshow)) img[data-image]";
const inline = "[data-definition-name='website.components.imageLayout'] img[data-image]";

export const CharacterDesignReferences = new PublicDataExtension({
  name: "Character Design References",
  baseUrl: "https://characterdesignreferences.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  async list(c, page, _order, q, cursor) {
    if (q) {
      const path = `/api/search/GeneralSearch${queryString({ q, p: page - 1, size: 200 })}`;
      type Result = { totalCount: number; items: { title: string; itemUrl: string; imageUrl?: string }[] };
      const r = await c.json<Result>(path);
      return { items: r.items.flatMap((entry) => {
        const id = sameSitePath(entry.itemUrl, c.baseUrl);
        return /^\/[^/]+\/[^/?]+\/?$/.test(id) ? [{ id, title: load(entry.title).root().text().trim(), cover: cover(c, entry.imageUrl) }] : [];
      }), next: page * 200 < r.totalCount };
    }
    const path = cursor || `/art-of-animation-${page}`;
    const $ = await c.html(path);
    const items = $("article.hentry").toArray().map((node) => {
      const article = $(node), link = article.find("h1.entry-title a").first();
      return { id: sameSitePath(link.attr("href"), c.url(path)), title: link.text().trim(), cover: cover(c, article.find(".excerpt-thumb img").attr("data-image")) };
    });
    const next = sameSitePath($("a#nextLink").attr("href"), c.url(path));
    return { items, next: !cursor && !next && items.length > 0, nextCursor: next || undefined };
  },
  async details(c, id) {
    const post = await item(c, id);
    const $ = load(post.body);
    return { id, title: load(post.title).root().text().trim(), cover: cover(c, post.assetUrl ?? $(gallery).first().attr("data-image")),
      synopsis: $(".sqs-block-html p").map((_, p) => $(p).text()).get().slice(0, 8).join("\n\n"),
      genres: [...(post.tags ?? []), ...(post.categories ?? [])],
    };
  },
  async chapters(c, id) { return [{ id, number: 1, title: "Gallery", date: (await item(c, id)).publishOn }]; },
  async pages(c, id) {
    const post = await item(c, id);
    const $ = load(post.body);
    return $(`${gallery}, ${inline}`).toArray().flatMap((node) => {
      const el = $(node);
      if (!el.closest(".sqs-block-gallery").length && el.closest(".sqs-block").find("a[href]").length) return [];
      const url = cover(c, el.attr("data-image"));
      return url ? [url] : [];
    });
  },
});
