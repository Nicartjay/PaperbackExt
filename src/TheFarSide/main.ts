import { ContentRating } from "@paperback/types";
import { PublicDataExtension, containsTitle } from "../utils/public-data/template";
import { sameSitePath, pageImage } from "../utils/public-html/template";

const series = [
  { id: "/", title: "The Daily Dose" }, { id: "/new-stuff", title: "New Stuff" },
  { id: "/comic-collections", title: "Comic Collections" }, { id: "/sketchbooks", title: "Sketchbooks" },
].map((entry) => ({ ...entry, author: "Gary Larson", artist: "Gary Larson" }));

export const TheFarSide = new PublicDataExtension({
  name: "The Far Side",
  baseUrl: "https://www.thefarside.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  list: (_c, _page, _order, q) => ({ items: series.filter((entry) => containsTitle(q, entry.title, entry.author)) }),
  async details(c, id) {
    const entry = series.find((s) => s.id === id);
    if (!entry) throw new Error("Unknown section of The Far Side.");
    const $ = await c.html(id);
    return { ...entry, synopsis: $("main p.lead").first().text().trim(),
      cover: pageImage($("main img[data-src]").first(), c.url(id)) || $('meta[property="og:image"]').attr("content"),
    };
  },
  async chapters(c, id) {
    let $ = await c.html(id);
    if (id === "/") {
      const seen = new Set<string>();
      const found: { id: string; title: string; date: number; number: number }[] = [];
      for (let day = 0; day < 31; day++) {
        const title = $(".tfs-section-header h3").first().text().trim();
        const date = Date.parse(title);
        if (!Number.isFinite(date)) break;
        const path = "/" + new Date(date).toISOString().slice(0, 10).replace(/-/g, "/");
        if (seen.has(path)) break;
        seen.add(path);
        found.push({ id: path, title, date, number: date / 86_400_000 / 100_000 });
        const previous = sameSitePath($("a.tfs-button:contains(Previous Day)").first().attr("href"), c.url(path));
        if (!previous) break;
        $ = await c.html(previous);
      }
      return found;
    }
    if (id === "/new-stuff") {
      const entrance = sameSitePath($("a.tfs-new-stuff-letter__door").first().attr("href"), c.url(id));
      if (!entrance) return [];
      $ = await c.html(entrance);
      return $(".swiper-slide[data-path]").toArray().flatMap((node) => {
        const slide = $(node), path = sameSitePath(slide.attr("data-path"), c.url(entrance));
        const title = path.split("/").filter(Boolean).pop()?.replace(/-/g, " ");
        return path && title ? [{ id: path, title, date: slide.find(".tfs-comic-new__meta > span").first().text().trim() }] : [];
      }).reverse();
    }
    return $("a.tfs-page-preview__header[href]").toArray().flatMap((node) => {
      const link = $(node), path = sameSitePath(link.attr("href"), c.url(id));
      const number = Number(path.split("/")[2]);
      return path.startsWith(`${id}/`) && Number.isFinite(number) ? [{ id: path, title: link.text().trim(), number }] : [];
    }).sort((a, b) => b.number - a.number);
  },
  async pages(c, id) {
    const $ = await c.html(id);
    const content = id.startsWith("/new-stuff/") ? $(".swiper-slide[data-path]").filter((_, node) => $(node).attr("data-path") === id)
      : $(".js-comic, .tfs-post__sketch-image");
    return content.find("img[data-src]").map((_, node) => pageImage($(node), c.url(id))).get().filter(Boolean);
  },
});
