import { ContentRating } from "@paperback/types";
import { PublicDataExtension, containsTitle } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

export const ComplexBowler = new PublicDataExtension({
  name: "Complex Bowler",
  baseUrl: "https://complexbowler.neocities.org",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  async list(c, _pg, _order, q) {
    const $ = await c.html("/");
    return { items: $(".project-section a:has(> img)").toArray().flatMap((node) => {
      const a = $(node), img = a.find("img").first();
      const id = sameSitePath(a.attr("href"), c.baseUrl);
      const title = img.attr("alt") || a.text().trim();
      return id && title && containsTitle(q, title) ? [{ id, title, cover: pageImage(img, c.baseUrl) }] : [];
    }) };
  },
  async details(c, id) {
    const $ = await c.html(id);
    const section = $(".project-section").first();
    return { id, title: section.find("h2").first().text().trim() || $("title").text().trim(),
      cover: pageImage(section.find("img").first(), c.url(id)), synopsis: section.children("p").map((_, p) => $(p).text().trim()).get().join("\n\n"),
    };
  },
  async chapters(c, id) {
    const $ = await c.html(id);
    return $(".chapter-list li a[href]").toArray().flatMap((node) => {
      const link = $(node), href = c.url(link.attr("href"), c.url(id));
      const local = sameSitePath(href, c.baseUrl);
      const album = /^https?:\/\/cubari\.moe\/read\/imgchest\/([a-z0-9]+)/i.exec(href)?.[1];
      if (!local && !album) return [];
      return [{ id: local || `imgchest:${album}`, title: link.text().trim() }];
    });
  },
  async pages(c, id) {
    if (/^imgchest:[a-z0-9]+$/i.test(id)) {
      const $ = await c.html(`https://imgchest.com/p/${id.split(":")[1]}`);
      const data = JSON.parse($("#app").attr("data-page") ?? "{}") as { props?: { post?: { files?: { link: string; position: number }[] } } };
      return (data.props?.post?.files ?? []).sort((a, b) => a.position - b.position).map((file) => file.link);
    }
    const $ = await c.html(id);
    const script = $("script").text();
    const values = /input_images\s*=\s*\[([^\]]*)\]/.exec(script)?.[1] ?? "";
    return [...values.matchAll(/"(https?:\/\/[^"\s]+)"/g)].map((match) => match[1]);
  },
});
