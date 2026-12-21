import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

async function catalog(c: PublicDataClient) {
  const url = c.url("/all-comics");
  const $ = await c.html(url);
  return $("a[href]:has(img)").toArray().flatMap((node) => {
    const link = $(node), id = sameSitePath(link.attr("href"), url).replace(/\/$/, "");
    const text = link.text().trim();
    if (!/^\/[^/]+$/.test(id) || !text.includes(" by ")) return [];
    const [title, author] = text.split(/ by /i, 2);
    const img = link.find("img").first();
    return [{ id, title: img.attr("alt") || title.trim(), cover: pageImage(img, url), author }];
  });
}

export const SnafuComic = new PublicDataExtension({
  name: "Snafu Comics",
  baseUrl: "https://www.snafu-comics.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  async list(c, _page, _order, q) { return { items: (await catalog(c)).filter((entry) => containsTitle(q, entry.title, entry.author)) }; },
  async details(c, id) {
    const entry = (await catalog(c)).find((entry) => entry.id === id);
    if (!entry) throw new Error("Series not found in the site's comic directory.");
    return entry;
  },
  async chapters(c, id) {
    const path = `${id}/archive`;
    const $ = await c.html(path);
    const heading = $("h1,h2,h3,h4").filter((_, node) => $(node).text().trim().toLowerCase() === "archive").first();
    const anchors = heading.length ? heading.nextUntil("h1,h2,h3,h4").find("a[href]") : $("a[href]");
    const url = c.url(path);
    const rows = anchors.toArray().flatMap((node) => {
      const href = sameSitePath($(node).attr("href"), url);
      const label = $(node).text().trim();
      return href.startsWith(`${id}/`) && href !== path && label ? [{ id: href, title: label, number: /\d+(?:\.\d+)?/.exec(label)?.[0] }] : [];
    });
    if (rows.length) return rows;
    return $("select option[value]").toArray().flatMap((node) => {
      const opt = $(node), raw = opt.attr("value")?.trim();
      const href = sameSitePath(raw, c.url(`${id}/`));
      return href.startsWith(`${id}/`) ? [{ id: href, title: opt.text().trim() }] : [];
    });
  },
  async pages(c, id) {
    const $ = await c.html(id);
    return $("img[src*='/comics/']").map((_, node) => pageImage($(node), c.url(id))).get().filter(Boolean);
  },
});
