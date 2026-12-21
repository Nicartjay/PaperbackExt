import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";
import { sameSitePath } from "../utils/public-html/template";

type Name = { title: string };
type Title = { title: string; poster?: string; typeLabel?: string; status?: string; synopsisHtml?: string;
  altTitles?: string[]; genres?: Name[]; authors?: Name[]; artists?: Name[];
  chapters: { id: string; number: number; name?: string; source?: string }[];
};
const details = (client: PublicDataClient, id: string) => client.next<Title>(id, (obj) => typeof obj.title === "string" && Array.isArray(obj.chapters));

export const LGBToon = new PublicDataExtension({
  name: "LGBToon",
  baseUrl: "https://lgbtoon.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: (id) => id,
  async list(client, page, order, keyword) {
    const query = queryString({ page, limit: 24, sort: order === "popular" ? "views_7d:desc" : "chapter_updated_at:desc", keyword });
    type Card = { href: string; title: string; cover?: string };
    const { data } = await client.json<{ data: { items: Card[]; totalPages: number } }>(`/api/titles${query}`);
    return { items: data.items.map((item) => ({ id: sameSitePath(item.href, client.baseUrl), title: item.title, cover: item.cover })), next: page < data.totalPages };
  },
  async details(client, id) {
    const t = await details(client, id);
    return { id, title: t.title, cover: t.poster, altTitles: t.altTitles, status: t.status,
      author: t.authors?.map((n) => n.title).join(", "), artist: t.artists?.map((n) => n.title).join(", "),
      genres: [...(t.genres ?? []).map((n) => n.title), t.typeLabel], synopsis: load(t.synopsisHtml ?? "").root().text(),
    };
  },
  async chapters(client, id) {
    const { chapters } = await details(client, id);
    return chapters.map((ch) => ({ id: ch.id, number: ch.number, title: ch.name, group: ch.source,
      date: /^[0-9a-f]{24}$/i.test(ch.id) ? parseInt(ch.id.slice(0, 8), 16) : undefined,
    }));
  },
  async pages(client, id, series) {
    const r = await client.next<{ initialPages: string[] }>(`${series.replace(/\/$/, "")}/chapter/${segment(id)}`, (obj) => Array.isArray(obj.initialPages));
    return r.initialPages;
  },
});
