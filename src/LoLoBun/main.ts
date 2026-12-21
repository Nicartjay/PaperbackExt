import { ContentRating } from "@paperback/types";
import { PublicDataExtension, queryString, segment } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

const path = (id: string) => `/c/${segment(id)}`;
type Response<T> = { data?: T };

export const LoLoBun = new PublicDataExtension({
  name: "LoLoBun",
  baseUrl: "https://www.lolobun.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  sharePath: path,
  async list(c, page, _order, q) {
    if (q) {
      type Search = { Items: { EntityId: number; Title: string; Cover?: string }[]; HasMore: boolean };
      const result = await c.json<Response<Search>>(`/ajax/Common.ashx${queryString({ op: "searchWorks", type: "comic", q, pi: page - 1 })}`);
      const items = (result.data?.Items ?? []).map((row) => ({ id: String(row.EntityId), title: row.Title,
        cover: row.Cover ? c.url(row.Cover, "https://osrs.sfacg.com/web/comic/images/Logo/") : undefined,
      }));
      return { items, next: result.data?.HasMore };
    }
    const $ = await c.html("/");
    return { items: $(".section-item:has(a.name[href^='/c/'])").toArray().flatMap((node) => {
      const el = $(node), link = el.find("a.name").first(), id = /\/c\/(\d+)\/?$/.exec(link.attr("href") ?? "")?.[1];
      return id ? [{ id, title: link.text().trim(), cover: pageImage(el.find("img.cover").first(), c.baseUrl) }] : [];
    }) };
  },
  async details(c, id) {
    const $ = await c.html(path(id));
    const [status, ...genres] = $(".header-item-info .info").text().split("·").map((entry) => entry.trim());
    return { id, title: $(".header-item-info .name").first().text().trim(), cover: pageImage($("img.header-item-cover").first(), c.baseUrl),
      synopsis: $("#comic-desc").text().trim(), status, genres,
    };
  },
  async chapters(c, id) {
    const $ = await c.html(path(id));
    let prior = 0, extra = 0;
    return $(".catalog-list .catalog-item").toArray().flatMap((node) => {
      const row = $(node), link = row.find(".title a").first();
      const chapter = sameSitePath(link.attr("href"), c.url(path(id)));
      if (!chapter.startsWith("/c/") || row.find(".icon-box img[src*=lock]").length) return [];
      const title = link.text().trim(), found = /^chapter\s*(\d+(?:\.\d+)?)$/i.exec(title)?.[1];
      if (found) { prior = Number(found); extra = 0; } else { extra++; }
      return [{ id: chapter, title, number: prior + extra / 100 }];
    }).reverse();
  },
  async pages(c, id) {
    const chapId = id.split("/").filter(Boolean).pop();
    if (!chapId || !/^\d+$/.test(chapId)) throw new Error("Invalid LoLoBun chapter ID.");
    const { data } = await c.json<Response<string[]>>("/ajax/comic.ashx?op=getChapterPic", `chapId=${segment(chapId)}`);
    return data ?? [];
  },
});
