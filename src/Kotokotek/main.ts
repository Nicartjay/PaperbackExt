import { ContentRating } from "@paperback/types";
import { load, type CheerioAPI } from "cheerio";
import {
  PublicDataClient,
  PublicDataExtension,
  containsTitle,
} from "../utils/public-data/template";
import { sameSitePath } from "../utils/public-html/template";
import { gzipBase64Url } from "./gzip";

interface ComicEntry {
  slug: string;
  title: string;
  cover: string;
}

interface RouterFetchData {
  urlData: {
    basePath: string;
    queryParams: string;
    appDefinitionId: string;
  };
  optionsData: {
    bodyData: {
      pageRoles: unknown;
      routerPrefix: string;
      config: unknown;
      roleVariations: unknown;
    };
  };
}

interface ViewerModel {
  siteFeaturesConfigs?: {
    dynamicPages?: {
      prefixToRouterFetchData?: Record<string, RouterFetchData>;
    };
  };
}

interface AccessTokens {
  apps?: Record<string, { instance?: string }>;
}

interface RouterResponse {
  result?: {
    data?: {
      items?: { mediagallery?: { src?: string }[] }[];
    };
  };
}

const SITE_PATH = "/kotokot-webcomics";
const MEDIA_URL = "https://static.wixstatic.com/media";
const IMAGE_URI_REGEX = /"uri":"([^"]+)"/;

// The site's Comics menu, in its order. The Uncensored Comics menu is for paying members only.
const COMICS: ComicEntry[] = [
  { slug: "swcensor", title: "Safeword is Handcuffs", cover: "cd69cd_9fc58e0c8bda4357abd8d3df2f14b6c7~mv2.jpg" },
  { slug: "di-censor", title: "Demon Inside", cover: "cd69cd_4a15d2e80b58401ab4e787e1025c4307~mv2.jpg" },
  { slug: "hccensor", title: "Handcuffs (old)", cover: "cd69cd_9c9a525b647b4095ab388f7b99902381~mv2.jpg" },
  { slug: "gdcensor", title: "Guard Dog", cover: "cd69cd_42dfa3efb91e45608e46558211b2545c~mv2.jpg" },
  { slug: "items-4", title: "Handcuffs remastered", cover: "cd69cd_d63f6d0dd6e14695813091650315524e~mv2.jpg" },
  { slug: "soecensor", title: "Surprise of Eternity", cover: "cd69cd_a4e59577f1f84baf93fcc3819634988c~mv2.jpg" },
];

// Each Wix comic page weighs ~1 MB, so briefly reuse the parsed HTML between details and chapters.
const htmlCache = new Map<string, { until: number; value: Promise<CheerioAPI> }>();

async function cachedHtml(c: PublicDataClient, path: string): Promise<CheerioAPI> {
  const url = c.url(path);
  const hit = htmlCache.get(url);
  if (hit && hit.until > Date.now()) return hit.value;
  if (htmlCache.size >= 16) htmlCache.delete(htmlCache.keys().next().value!);
  const value = c.html(url);
  htmlCache.set(url, { until: Date.now() + 60_000, value });
  try {
    return await value;
  } catch (error) {
    if (htmlCache.get(url)?.value === value) htmlCache.delete(url);
    throw error;
  }
}

function comicId(slug: string): string {
  return `${SITE_PATH}/${slug}`;
}

function toSeries(comic: ComicEntry) {
  return {
    id: comicId(comic.slug),
    title: comic.title,
    cover: `${MEDIA_URL}/${comic.cover}`,
    author: "Kotokot",
    status: "Completed",
    sharePath: comicId(comic.slug),
  };
}

function formatChapterName(path: string): string {
  const slug = path.split("/").filter(Boolean).pop() ?? "";
  const label = slug.replace(/-/g, " ");
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Chapter";
}

function parseQueryParams(raw: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const part of raw.split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    if (eq < 0) params[part] = "";
    else params[part.slice(0, eq)] = part.slice(eq + 1);
  }
  return params;
}

export const Kotokotek = new PublicDataExtension({
  name: "Kotokotek",
  baseUrl: "https://kotokotek.wixsite.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  sharePath: (id) => id,
  list(_c, _page, _order, query) {
    return {
      items: COMICS.filter((comic) => containsTitle(query, comic.title)).map(toSeries),
    };
  },
  async details(c, id) {
    const known = COMICS.find((comic) => comicId(comic.slug) === id);
    const $ = await cachedHtml(c, id);
    const title =
      $("main h1").first().text().trim().replace(/ episodes$/, "") ||
      known?.title ||
      "";
    const info = $("main [data-image-info]").first().attr("data-image-info") ?? "";
    const uri = IMAGE_URI_REGEX.exec(info)?.[1];
    return {
      id,
      title,
      cover: uri ? `${MEDIA_URL}/${uri}` : known ? `${MEDIA_URL}/${known.cover}` : undefined,
      author: "Kotokot",
      status: "Completed",
      sharePath: id,
    };
  },
  async chapters(c, id) {
    const $ = await cachedHtml(c, id);
    const pageUrl = c.url(id);
    const seen = new Set<string>();
    const paths: string[] = [];
    for (const node of $(`a[href*='${id}/']`).toArray()) {
      const path = sameSitePath($(node).attr("href"), pageUrl).split("?")[0];
      if (!path || seen.has(path)) continue;
      seen.add(path);
      paths.push(path);
    }
    return paths.reverse().map((path) => ({
      id: path,
      title: formatChapterName(path),
    }));
  },
  // The episode pages only render their first images; the rest comes from Wix's dynamic pages router.
  async pages(c, chapterId) {
    const chapterUrl = c.url(chapterId);
    const withoutBase = chapterId.startsWith(`${SITE_PATH}/`)
      ? chapterId.slice(`${SITE_PATH}/`.length)
      : chapterId.replace(/^\/+/, "");
    const slash = withoutBase.indexOf("/");
    const prefix = slash < 0 ? withoutBase : withoutBase.slice(0, slash);
    const routerSuffix = slash < 0 ? "" : withoutBase.slice(slash);

    const xhrHeaders = {
      referer: chapterUrl,
      "x-requested-with": "XMLHttpRequest",
    };

    const [tokenRes, pageRes] = await Promise.all([
      c.request(`${SITE_PATH}/_api/v1/access-tokens`, "application/json", undefined, xhrHeaders),
      c.request(chapterUrl, "text/html"),
    ]);

    const tokens = JSON.parse(tokenRes.body) as AccessTokens;
    const $ = load(pageRes.body);
    const modelText = $("script#wix-viewer-model").first().text();
    if (!modelText) throw new Error("Wix viewer model not found on episode page.");
    const model = JSON.parse(modelText) as ViewerModel;
    const router = model.siteFeaturesConfigs?.dynamicPages?.prefixToRouterFetchData?.[prefix];
    if (!router) throw new Error(`Dynamic router config not found for "${prefix}".`);

    const appToken = tokens.apps?.[router.urlData.appDefinitionId]?.instance;
    if (!appToken) throw new Error("Public visitor access token was not returned.");

    const bodyData = router.optionsData.bodyData;
    const payload = {
      urlParams: parseQueryParams(router.urlData.queryParams),
      body: {
        pageRoles: bodyData.pageRoles,
        routerPrefix: bodyData.routerPrefix,
        config: bodyData.config,
        roleVariations: bodyData.roleVariations,
        requestInfo: { env: "browser", formFactor: "mobile" },
        routerSuffix,
        fullUrl: chapterUrl,
      },
    };

    const routerBase = router.urlData.basePath.replace(/\/$/, "");
    const routerUrl = `${routerBase}/pages?.r=${gzipBase64Url(JSON.stringify(payload))}`;
    const routerRes = await c.request(routerUrl, "application/json", undefined, {
      ...xhrHeaders,
      Authorization: appToken,
    });

    const data = JSON.parse(routerRes.body) as RouterResponse;
    const gallery = data.result?.data?.items?.[0]?.mediagallery ?? [];
    return gallery.flatMap((media) => {
      const src = media.src?.trim();
      if (!src) return [];
      const mediaId = src.replace(/^wix:image:\/\/v1\//, "").split("/")[0];
      return mediaId ? [`${MEDIA_URL}/${mediaId}`] : [];
    });
  },
});
