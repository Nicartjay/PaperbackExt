import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

export const BabesRater = new PublicDataExtension({
  name: "Babes Rater",
  baseUrl: "https://babesrater.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  async list(c, _page, _order, q) {
    const path = q ? `/search/searchbyname${queryString({ name: q })}` : "/hottest/girls";
    const $ = await c.html(path);
    const items = $(q ? "li.picListAll" : ".hottestLeft ol > li").toArray().map((node) => {
      const row = $(node), a = row.find(q ? ".picListAllName a" : "h2 a").first();
      return { id: sameSitePath(a.attr("href"), c.url(path)), title: a.text().trim(), cover: pageImage(row.find("img").first(), c.url(path)) };
    });
    return { items };
  },
  async details(c, id) {
    const $ = await c.html(id);
    return { id, title: $("h1 [itemprop=name]").text().trim(), cover: $('meta[property="og:image"]').attr("content"),
      altTitles: $("#nudePictures p.alias").text().split(" is also known as ")[1]?.split(/,\s*/),
    };
  },
  async chapters(c, id) {
    const $ = await c.html(id), url = c.url(id);
    const items: { id: string; title: string; number?: number }[] = [];
    for (const [selector, param, title] of [["#nudePictures", "page", "Pictures"], ["#hrPictures", "pageHot", "Top-rated pictures"]]) {
      if (!$(selector).find("li").length) continue;
      const count = Number(/Page\s+\d+\s+of\s+(\d+)/i.exec($(selector).find(".pagination").text())?.[1] ?? 1);
      for (let i = 1; i <= Math.min(count, 100); i++) items.push({ id: `${id}${queryString({ [param]: i })}`, title: `${title}, page ${i}` });
    }
    $("#galleriesContainer li.galleries a").each((_, node) => {
      const a = $(node), path = sameSitePath(a.attr("href"), url);
      if (path.startsWith("/gallery/")) items.push({ id: path, title: a.text().trim() });
    });
    return items.map((item, n) => ({ ...item, number: n + 1 })).reverse();
  },
  async pages(c, id) {
    const $ = await c.html(id);
    const selector = id.startsWith("/gallery/") ? ".galleryPics img"
      : id.includes("?pageHot=") ? "#hrPictures li.getMorePartialLiHot a > img" : "#nudePictures li.getMorePartialLi a > img";
    return $(selector).map((_, node) => pageImage($(node), c.url(id))).get().filter(Boolean);
  },
});
