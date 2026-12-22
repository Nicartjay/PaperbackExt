import { ContentRating } from "@paperback/types";
import type { CheerioAPI } from "cheerio";
import {
  containsTitle,
  PublicDataExtension,
  PublicSeries,
  segment,
} from "../utils/public-data/template";

interface WixViewerModel {
  siteFeaturesConfigs?: {
    router?: {
      pagesMap?: Record<string, { title?: string; pageUriSEO?: string }>;
    };
  };
}

const AUTHOR = "Cathexis";
const MEDIA_URL = "https://static.wixstatic.com/media";
const SEX_THERAPY_SLUG = "sextherapy";
const SEX_THERAPY_COVER = `${MEDIA_URL}/b0c0d6_ee71b25cbc554d6596e29122c078d1a4~mv2_d_4302_6072_s_4_2.jpg/v1/fit/w_600,h_900,q_90/cover.jpg`;
const NUMBER_REGEX = /\d+(\.\d+)?/;

function pageTitles($: CheerioAPI): Map<string, string> {
  const map = new Map<string, string>();
  const raw = $("script#wix-viewer-model").first().text();
  if (!raw) return map;
  try {
    const model = JSON.parse(raw) as WixViewerModel;
    for (const page of Object.values(
      model.siteFeaturesConfigs?.router?.pagesMap ?? {},
    )) {
      if (page.pageUriSEO && page.title) {
        map.set(page.pageUriSEO, page.title.trim());
      }
    }
  } catch {
    // leave map empty
  }
  return map;
}

function wixOriginalMedia(src: string | undefined): string {
  if (!src) return "";
  const match = src.match(/static\.wixstatic\.com\/media\/([^/?#]+)/i);
  return match?.[1] ? `${MEDIA_URL}/${match[1]}` : src;
}

function slugFromHref(href: string | undefined): string {
  if (!href) return "";
  const path = href
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/[?#].*$/, "")
    .replace(/^\/+|\/+$/g, "");
  return path;
}

function encodedPath(slug: string): string {
  return (
    "/" +
    slug
      .split("/")
      .filter(Boolean)
      .map((part) => segment(part))
      .join("/")
  );
}

export const Cathexis = new PublicDataExtension({
  name: "Cathexis",
  baseUrl: "https://www.cathexis.world",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: false,
  sharePath: (id) => encodedPath(id),
  async list(client, page, _order, q) {
    if (page > 1) return { items: [], next: false };
    const $ = await client.html("/fan-comics");
    const titles = pageTitles($);
    const items: (PublicSeries & { names: string[] })[] = [];

    const sexTherapyTitle = titles.get(SEX_THERAPY_SLUG) ?? "Sex Therapy";
    items.push({
      id: SEX_THERAPY_SLUG,
      title: sexTherapyTitle,
      cover: SEX_THERAPY_COVER,
      names: [sexTherapyTitle],
    });

    $(".wixui-repeater__item:has(a.wixui-button[href])").each((_, el) => {
      const item = $(el);
      const link = item.find("a.wixui-button").first();
      const slug = slugFromHref(link.attr("href"));
      if (!slug) return;
      const title = titles.get(slug);
      if (!title) return;
      const cover = wixOriginalMedia(item.find("img").first().attr("src"));
      items.push({
        id: slug,
        title,
        cover,
        names: [title, link.text().trim()],
      });
    });

    return {
      items: items.filter((entry) => containsTitle(q, ...entry.names)),
      next: false,
    };
  },
  async details(client, id) {
    const $ = await client.html(encodedPath(id));
    const titles = pageTitles($);
    const buttons = $(".wixui-repeater__item .wixui-button");
    const linked = buttons.filter((_, el) => Boolean($(el).attr("href")));
    const status =
      linked.length > 0 && linked.length < buttons.length
        ? "Ongoing"
        : linked.length === 0
          ? "Completed"
          : "Unknown";
    return {
      id,
      title: titles.get(id) ?? id,
      author: AUTHOR,
      artist: AUTHOR,
      cover: id === SEX_THERAPY_SLUG ? SEX_THERAPY_COVER : undefined,
      status,
    };
  },
  async chapters(client, id) {
    const $ = await client.html(encodedPath(id));
    const linked = $(".wixui-repeater__item .wixui-button[href]");
    if (linked.length === 0) {
      return [{ id, number: 1, title: "Chapter" }];
    }
    const chapters: { id: string; title: string; num: number }[] = [];
    linked.each((_, el) => {
      const link = $(el);
      const slug = slugFromHref(link.attr("href"));
      if (!slug) return;
      const title = link.text().trim();
      const match = title.match(NUMBER_REGEX);
      chapters.push({
        id: slug,
        title: title || slug,
        num: match ? parseFloat(match[0]) : 0,
      });
    });
    chapters.sort((a, b) => b.num - a.num);
    return chapters.map((ch) => ({
      id: ch.id,
      title: ch.title,
      number: ch.num || undefined,
    }));
  },
  async pages(client, chapterId) {
    const $ = await client.html(encodedPath(chapterId));
    const urls: string[] = [];
    $("#PAGES_CONTAINER .wixui-image img").each((_, img) => {
      const url = wixOriginalMedia($(img).attr("src"));
      if (url) urls.push(url);
    });
    return urls;
  },
});
