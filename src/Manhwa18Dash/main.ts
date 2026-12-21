import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, containsTitle } from "../utils/public-data/template";
import { pageImage } from "../utils/public-html/template";

type Series = { slug: string; title: string; author: string; alt_titles?: string; genres: string[]; status: string; cover: string };
const cdn = "https://cdn.manhwa18dash.com/";
const titleUrl = (id: string) => `/manga/${encodeURIComponent(id)}`;
const documentFor = (c: PublicDataClient, id: string) => c.html(titleUrl(id));

export const Manhwa18Dash = new PublicDataExtension({
  name: "Manhwa18Dash",
  baseUrl: "https://manhwa18dash.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: titleUrl,
  async list(c, _page, order, q) {
    const { series } = await c.cachedJson<{ series: Series[] }>("/data.json", 300);
    const found = series.filter((s) => containsTitle(q, s.title, s.author, s.alt_titles));
    if (order !== "search" && found.length) {
      const stats = await c.cachedJson<Record<string, { stats?: { views?: number; last_update?: string }; chapters?: string[] }>>("/upload.php?fetch=all_data", 300);
      found.sort((a, b) => order === "popular" ? (stats[b.slug]?.stats?.views ?? 0) - (stats[a.slug]?.stats?.views ?? 0)
        : (stats[b.slug]?.stats?.last_update ?? "").localeCompare(stats[a.slug]?.stats?.last_update ?? "") ||
          (stats[b.slug]?.chapters?.length ?? 0) - (stats[a.slug]?.chapters?.length ?? 0));
    }
    return { items: found.map((s) => ({ id: s.slug, title: s.title, cover: c.url(s.cover, cdn) })) };
  },
  async details(c, id) {
    const $ = await documentFor(c, id);
    return { id, title: $("#mangaTitle").text().trim(), cover: pageImage($("#mangaCoverImg").first(), c.baseUrl),
      author: $("#mangaAuthor").text().trim(), genres: $("#mangaGenres a.tag").map((_, node) => $(node).text()).get(),
      status: $("#mangaGenres span.tag").text(), synopsis: $("#mangaSynopsis").text().trim(),
    };
  },
  async chapters(c, id) {
    const $ = await documentFor(c, id);
    return $("#chapter-list a.chapter-card[data-ch]").toArray().flatMap((node) => {
      const row = $(node), chapter = row.attr("data-ch");
      if (!chapter || !/^[\d.-]+$/.test(chapter)) return [];
      const date = row.attr("data-added")?.replace(" ", "T");
      return [{ id: chapter, number: chapter, title: row.find(".ch-num").text().trim(), date: date ? `${date}Z` : undefined }];
    });
  },
  async pages(c, id, series) {
    const path = `${titleUrl(series)}/chapter-${encodeURIComponent(id)}`;
    const $ = await c.html(path);
    const pages = $("#pages-container img.manga-page").map((_, node) => pageImage($(node), c.url(path))).get().filter(Boolean);
    const folder = pages[0]?.replace(/^https?:\/\/[^/]+\//i, "").split("/")[2];
    return folder === id ? pages : [];
  },
});
