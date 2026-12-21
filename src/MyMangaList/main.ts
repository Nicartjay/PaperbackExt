import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

export const MyMangaList = new PublicDataExtension({
  name: "MyMangaList",
  baseUrl: "https://www5.mymangalist.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => id,
  async list(c, page, order, q) {
    const path = `/advanced-search${queryString({ page, q, content_type: "Series", sort: order === "popular" ? "popular" : order === "latest" ? "newest" : undefined })}`;
    const $ = await c.html(path);
    const items = $("[data-results-feed] a.cardish").toArray().map((node) => ({
      id: sameSitePath($(node).attr("href"), c.baseUrl), title: $(node).find(".card-copy strong").text().trim(),
      cover: pageImage($(node).find("img").first(), c.baseUrl),
    }));
    return { items, next: !!$("[data-search-results-shell]").attr("data-next-page-url") };
  },
  async details(c, id) {
    const $ = await c.html(id);
    const field = (label: string) => $(`.meta-grid .meta-card:has(small:contains(${label})) strong`).first().text().trim();
    return { id, title: $("h1.page-heading").text().trim(), cover: pageImage($("section.hero img").first(), c.baseUrl),
      genres: $(".genre-cluster .chip").map((_, n) => $(n).text()).get(), author: field("Author"), artist: field("Artist"),
      status: field("Status"), synopsis: $("section.panel:has(> h2:contains(Story Overview)) > p").text().trim(),
      altTitles: $("p.page-lead").text().replace(/^Alternative title:\s*/, "").split(/,\s*/).filter((entry) => /[^?\s]/.test(entry)),
    };
  },
  async chapters(c, id) {
    const $ = await c.html(id);
    const permalink = $("#chapterGroups").attr("data-title-permalink");
    if (!permalink) return [];
    let offset = 0;
    const chapters = await c.all(async () => {
      type Raw = { href: string; label: string; published_date?: string };
      const r = await c.json<{ group: { items: Raw[] }; next_offset: number; has_more: boolean }>(
        `/api/titles/chapters.php${queryString({ permalink, offset, limit: 50 })}`,
      );
      const next = r.has_more && r.next_offset > offset;
      offset = r.next_offset;
      return { items: r.group.items, next };
    }, (entry) => entry.href);
    return chapters.map((entry) => ({ id: sameSitePath(entry.href.startsWith("/") ? entry.href : `/${entry.href}`, c.baseUrl),
      title: entry.label, date: entry.published_date, number: /\d+(?:\.\d+)?/.exec(entry.label)?.[0],
    }));
  },
  async pages(c, id) {
    const $ = await c.html(id);
    const script = $("script").toArray().find((node) => $(node).text().includes("MYMANGALIST_READER"));
    const json = /MYMANGALIST_READER\s*=\s*(\{[^\n]+\})\s*;/.exec(script ? $(script).text() : "")?.[1];
    return json ? (JSON.parse(json) as { pageUrls: string[] }).pageUrls : [];
  },
});
