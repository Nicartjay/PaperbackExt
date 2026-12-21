import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

export const BabeSource = new PublicDataExtension({
  name: "BabeSource",
  baseUrl: "https://babesource.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => id,
  async list(c, page, order, q, cursor) {
    const path = q ? cursor || `/searchgate.php${queryString({ mode: "search", type: "photos", q })}`
      : `/${order === "popular" ? "most-viewed" : "newest"}/${page > 1 ? `page${page}.html` : ""}`;
    const $ = await c.html(path);
    const url = c.url(path);
    const items = $(".main-content__cards .main-content__tumba a.main-content__card-link[href*='/galleries/']").toArray().map((node) => {
      const link = $(node), img = link.find("img").first();
      return { id: sameSitePath(link.attr("href"), url), title: img.attr("alt")?.trim() ?? "", cover: pageImage(img, url) };
    });
    const next = sameSitePath($("a.paginations__next[rel=next]").attr("href"), url);
    return { items, next: !q && Boolean(next), nextCursor: q && next.startsWith("/search/") ? next : undefined };
  },
  async details(c, id) {
    const $ = await c.html(id);
    const title = $("title").text().trim().replace(/\s*\|[^|]+$/, "");
    return { id, title, cover: pageImage($("a.slideshowGalleryImage img").first(), c.url(id)),
      artist: $(".aside-setting__chapter--models a strong").map((_, node) => $(node).text()).get().join(", "),
      genres: $(".aside-setting__chapter--categories a, a.aside-setting__category-link").map((_, node) => $(node).text()).get(),
      status: "Completed",
    };
  },
  async chapters(c, id) {
    const $ = await c.html(id);
    return $("a.slideshowGalleryImage[href]").length ? [{ id, number: 1, title: "Gallery" }] : [];
  },
  async pages(c, id) {
    const $ = await c.html(id);
    return $("a.slideshowGalleryImage[href]").map((_, node) => c.url($(node).attr("href"), c.url(id))).get().filter(Boolean);
  },
});
