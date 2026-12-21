import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

const comic = { id: "/comic/archive", title: "Transfusions", cover: "/uploads/1537402414-2_joa.png", author: "Anni K.", status: "Completed" };
async function archive(client: PublicDataClient) {
  const $ = await client.html(comic.id);
  const parents: { indent: number; name: string }[] = [];
  return $(".cc-storyline-contain").toArray().flatMap((node) => {
    const el = $(node), link = el.find(".cc-storyline-header a").first();
    const id = sameSitePath(link.attr("href"), client.url(comic.id));
    if (!id) return [];
    const indent = Number(/margin-left:\s*(\d+)/.exec(el.attr("style") ?? "")?.[1] ?? 0);
    while (parents.length && parents[parents.length - 1].indent >= indent) parents.pop();
    const name = link.text().trim();
    const title = [...parents.map((parent) => parent.name), name].join(" - ");
    parents.push({ indent, name });
    return [{ id, title }];
  });
}

export const Transfusions = new PublicDataExtension({
  name: "Transfusions",
  baseUrl: "https://transfusionscomic.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  list: (_c, _p, _o, q) => ({ items: containsTitle(q, comic.title, comic.author) ? [comic] : [] }),
  details: () => comic,
  async chapters(c) {
    const entries = await archive(c);
    const result: { id: string; title: string; date: string }[] = [];
    for (let offset = 0; offset < entries.length; offset += 3) {
      result.push(...await Promise.all(entries.slice(offset, offset + 3).map(async (entry) => {
        const $ = await c.html(entry.id);
        return { ...entry, date: $(".cc-publishtime").first().text().replace(/^Posted\s+/, "").replace(" at ", " ").trim() };
      })));
    }
    return result.sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0))
      .map((entry, i) => ({ ...entry, number: i + 1 })).reverse();
  },
  async pages(c, id) {
    const nextStorylines = new Set((await archive(c)).filter((entry) => entry.id !== id).map((entry) => entry.id));
    const visited = new Set<string>();
    const pages: string[] = [];
    let path = id;
    while (path && !nextStorylines.has(path) && !visited.has(path) && visited.size < 500) {
      visited.add(path);
      const $ = await c.html(path);
      const img = pageImage($("#cc-comic").first(), c.url(path));
      if (!img) break;
      pages.push(img);
      path = sameSitePath($("a.cc-next").first().attr("href"), c.url(path));
    }
    return pages;
  },
});
