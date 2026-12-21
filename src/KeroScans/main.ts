import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

export const KeroScans = new PublicDataExtension({
  name: "KeroScans",
  baseUrl: "https://keroscans.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => id,
  async list(c, page, order, q) {
    const path = q.length >= 3 ? `/search${queryString({ page, q })}` : `/series${queryString({ page, sort: order === "latest" ? "latest" : "popular" })}`;
    const $ = await c.html(path);
    const items = $("article a[href^='/series/comic/']:has(.ks-cover)").toArray().map((node) => {
      const link = $(node);
      return { id: sameSitePath(link.attr("href"), c.url(path)), title: link.find("h3").text().trim(),
        cover: pageImage(link.find(".ks-cover img").first(), c.url(path)),
      };
    });
    return { items, next: $('nav[aria-label="Pagination"] a[rel="next"]').length > 0 };
  },
  async details(c, id) {
    const $ = await c.html(id);
    const field = (label: string) => $('aside[aria-label="Series details"] dl dt').filter((_, n) => $(n).text().trim() === label).next("dd").first().text().trim();
    return { id, title: $("#series-title").text().trim(), cover: pageImage($('section[aria-label="Cover"] img').first(), c.url(id)),
      status: field("Status"), author: field("Author"), artist: field("Artist"), synopsis: $(".ks-sp__summary").text().trim(),
      genres: $('ul[aria-label="Genres"] li, ul[aria-label="Tags"] li').map((_, el) => $(el).text().trim().replace(/^#/, "")).get(),
    };
  },
  async chapters(c, id) {
    const entries = await c.all(async (page) => {
      const path = page > 1 ? `${id}${queryString({ page, partial: "chapters" })}` : id;
      const $ = await c.html(path);
      const items = $("#chapter-list ol li[data-access]").toArray().flatMap((node) => {
        const row = $(node), a = row.find("a").first();
        const link = sameSitePath(a.attr("href"), c.url(id));
        if (!link) return [];
        const number = a.attr("data-chapter-number");
        return [{ id: link, title: number ? `Chapter ${number}` : a.text().trim(), number, date: row.find("time").attr("datetime"),
          locked: row.attr("data-access") !== "free",
        }];
      });
      return { items, next: $("#chapter-list div[data-chapter-more-wrap]").length > 0 };
    }, (item) => item.id);
    return entries;
  },
  async pages(c, id) {
    const $ = await c.html(id);
    return $("ol.ks-pages li.ks-page img").map((_, node) => pageImage($(node), c.url(id))).get().filter(Boolean);
  },
});
