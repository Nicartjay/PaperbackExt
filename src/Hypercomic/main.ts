import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

const series = (id: string) => `/Webtoon/episode/${segment(id)}/1/`;

async function publicEpisodes(client: PublicDataClient, id: string) {
  const first = await client.html(series(id));
  const count = Math.min(Number(/totalPage\s*=\s*(\d+)/.exec(first("script").text())?.[1] ?? 1), 100);
  const all = await client.all(async (page) => {
    const $ = page === 1 ? first : load((await client.request(
      `/Webtoon/episode/${segment(id)}/${page}/2/asc?vtype=ajax`, "text/html",
      undefined, { "x-requested-with": "XMLHttpRequest" },
    )).body);
    const items = $(".webtoon_list_type_06 a[onclick]").toArray().flatMap((node) => {
      const a = $(node), action = a.attr("onclick") ?? "";
      const match = /^\s*(?:return\s+)?(viewPage|webtoonpay)\(['"](\d+)["']/.exec(action);
      return match ? [{ id: match[2], title: a.find(".title").text().trim(), locked: match[1] === "webtoonpay" }] : [];
    });
    return { items, next: page < count };
  }, (entry) => entry.id);
  return all.reverse();
}

export const Hypercomic = new PublicDataExtension({
  name: "HYPERCOMIC",
  baseUrl: "https://play.hypercomic.io",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: series,
  async list(c, page, order, title) {
    if (order === "latest" || (!title && order === "search")) {
      const query = queryString({ page, vtype: "ajax", weekday: 7, lang: "en" });
      const headers = { "x-requested-with": "XMLHttpRequest" };
      const response = await c.request(`/Webtoon${query}`, "application/json", undefined, headers);
      const data = JSON.parse(response.body) as { data: { CONT_IDX?: string; TITLE?: string; THUMBNAIL?: string; cnt?: string }[]; totalpage?: number };
      return { items: data.data.flatMap((item) => item.CONT_IDX && item.TITLE ? [{ id: item.CONT_IDX, title: item.TITLE.trim(),
        cover: item.THUMBNAIL ? c.url(item.THUMBNAIL, "https://d2gfgyilxd7m0r.cloudfront.net/") : undefined,
      }] : []), next: data.totalpage !== undefined && page < Number(data.totalpage) };
    }
    const path = "/Webtoon/searchlist";
    const document = title ? load((await c.request(path, "text/html", `searchval=${segment(title)}`)).body) : await c.html(path);
    const items = document(title ? "#searchcont > li > a" : "ul.search_list > li > a").toArray().flatMap((node) => {
      const a = document(node), href = sameSitePath(a.attr("href"), c.url(path));
      const id = /^\/Webtoon\/episode\/(\d+)/i.exec(href)?.[1];
      return id ? [{ id, title: a.find(".title").text().trim(), cover: pageImage(a.find("img").first(), c.url(path)) }] : [];
    });
    return { items };
  },
  async details(c, id) {
    const $ = await c.html(series(id));
    return { id, title: $(".contents_wrap .text-xl").first().text().trim(), author: $(".contents_wrap p.font-light").first().text().trim(),
      cover: pageImage($(".contents_wrap img").first(), c.url(series(id))), genres: $(".contents_wrap a[href='#']").map((_, node) => $(node).text()).get(),
      synopsis: $(".info_text p").map((_, node) => $(node).text().trim()).get().join("\n\n"),
    };
  },
  chapters: publicEpisodes,
  async pages(c, id, mangaId) {
    if (!(await publicEpisodes(c, mangaId)).some((episode) => episode.id === id && !episode.locked)) {
      throw new Error("This episode isn't marked as free on HYPERCOMIC.");
    }
    const path = `/Webtoon/episodeview/${segment(mangaId)}/${segment(id)}/1/1/asc`;
    const $ = await c.html(path);
    return $(".webtoon_view img").map((_, node) => pageImage($(node), c.url(path))).get().filter(Boolean);
  },
});
