import { ContentRating } from "@paperback/types";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import {
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
  type PublicChapter,
  type PublicSeries,
} from "../utils/public-data/template";
import { unpack } from "./unpack";

const CHAPTER_ID_REGEX = /var chapter_id\s*=\s*(\d+)/;
const IMAGE_COUNT_REGEX = /var imagecount\s*=\s*(\d+)/;
const VOTES_REGEX = /^\((\d+) Votes\)$/;
const CHAPTER_NUM_REGEX = /^c(\d+(?:\.\d+)?)$/;
const IMAGE_HOST_REGEX = /var pix=["']([^"']+)["']/;
const IMAGE_PATH_REGEX = /var pvalue=\[["']([^"']+)["']/;

function ownText(el: Cheerio<AnyNode>): string {
  return el
    .contents()
    .filter((_, node) => node.type === "text")
    .text()
    .trim();
}

function isLicensed($: CheerioAPI): boolean {
  return (
    $("div").filter((_, el) => ownText($(el)).includes("has been licensed")).length > 0
  );
}

function extractSlug(href: string | undefined, client: PublicDataClient): string | undefined {
  const resolved = client.url(href);
  if (!resolved) return undefined;
  try {
    const parts = new URL(resolved).pathname.split("/").filter(Boolean);
    return parts.length >= 2 && parts[0] === "manga" ? parts[1] : undefined;
  } catch {
    return undefined;
  }
}

function parseChapterDate(raw: string): string | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const cleaned = text.includes("day ") ? text.slice(text.indexOf("day ") + 4).trim() : text;
  const normalized = cleaned.replace(",", ", ");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function infoRow($: CheerioAPI, root: Cheerio<AnyNode>, label: string): Cheerio<AnyNode> {
  return root.find("p").filter((_, el) =>
    $(el)
      .find("span")
      .filter((_, s) => ownText($(s)).includes(label)).length > 0,
  );
}

const pageCache = new Map<string, { until: number; value: Promise<CheerioAPI> }>();

async function fetchMangaDoc(client: PublicDataClient, id: string): Promise<CheerioAPI> {
  const path = `/manga/${segment(id)}`;
  const key = `${client.baseUrl}${path}`;
  const cached = pageCache.get(key);
  if (cached && cached.until > Date.now()) return cached.value;
  if (pageCache.size >= 32) {
    const oldest = pageCache.keys().next().value;
    if (oldest !== undefined) pageCache.delete(oldest);
  }
  const value = client.html(path);
  pageCache.set(key, { until: Date.now() + 30_000, value });
  try {
    return await value;
  } catch (error) {
    if (pageCache.get(key)?.value === value) pageCache.delete(key);
    throw error;
  }
}

export const MangaHome = new PublicDataExtension({
  name: "MangaHome",
  baseUrl: "https://www.mangahome.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  rateLimit: { numberOfRequests: 3, bufferInterval: 1 },
  sharePath: (id) => `/manga/${segment(id)}`,

  async list(client, page, order, query) {
    const trimmed = query.trim();
    const path =
      order === "search" && trimmed
        ? `/search${queryString({ page, name_method: "cw", name: trimmed, advopts: "1" })}`
        : order === "latest"
          ? `/latest/${page}.html`
          : `/directory/${page}.htm`;

    const $ = await client.html(path);
    const items: PublicSeries[] = [];

    $("ul.manga-list .post").each((_, element) => {
      const post = $(element);
      const link = post.find("p.title a").first();
      const id = extractSlug(link.attr("href"), client);
      if (!id) return;

      const text = link.text().trim();
      // Link text is truncated with "..." on long titles; title attr breaks at unescaped quotes.
      const title =
        text && !text.endsWith("...") ? text : link.attr("title")?.trim() || text;
      if (!title) return;

      items.push({
        id,
        title,
        cover: client.url(post.find("img").first().attr("src")),
        sharePath: `/manga/${segment(id)}`,
      });
    });

    const next = $(".page-nav a.next").length > 0;
    return { items, next };
  },

  async details(client, id) {
    const $ = await fetchMangaDoc(client, id);
    const detail = $(".manga-detail").first();
    if (!detail.length) throw new Error("Series not found.");

    const info = detail.find(".detail-info").first();
    const middle = detail.find(".manga-detailmiddle").first();

    const title = detail.find("h1").first().text().trim() || id;
    const cover = detail.find("img.detail-cover").first().attr("src");
    const author =
      infoRow($, info, "Author")
        .find("a")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
        .join(", ") || undefined;
    const artist =
      infoRow($, info, "Artist")
        .find("a")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
        .join(", ") || undefined;
    const genres = infoRow($, middle, "Genre")
      .find("a")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);

    const status = isLicensed($)
      ? undefined
      : ownText(infoRow($, info, "Status").first()) || undefined;

    const votesText = info.find(".count-number").first().text().trim();
    const votes = VOTES_REGEX.exec(votesText)?.[1];
    const score = info.find(".score-number").first().text().trim();
    const rank = ownText(infoRow($, info, "Rank").first());
    const synopsisText = middle
      .find("p.hide.mobile-none")
      .first()
      .contents()
      .filter((_, node) => node.type === "text")
      .text()
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n");

    const metaLines: string[] = [];
    if (score && votes) metaLines.push(`Rating: ${score}/5 (${votes} votes)`);
    if (rank && /^\d+$/.test(rank)) metaLines.push(`Rank #${rank}`);
    const synopsis = [metaLines.join(" · "), synopsisText].filter(Boolean).join("\n\n");

    const altTitles = ownText(
      middle
        .find("p")
        .filter((_, el) =>
          $(el)
            .children("span")
            .filter((_, s) => ownText($(s)).includes("Alternative Name")).length > 0,
        )
        .first(),
    )
      .split(";")
      .map((t) => t.trim())
      .filter(Boolean);

    return {
      id,
      title,
      cover,
      author,
      artist,
      synopsis,
      status,
      genres,
      altTitles,
      sharePath: `/manga/${segment(id)}`,
    };
  },

  async chapters(client, id) {
    const $ = await fetchMangaDoc(client, id);
    if (isLicensed($)) return [];

    const chapters: PublicChapter[] = [];
    $("ul.detail-chlist > li").each((_, element) => {
      const row = $(element);
      const link = row.find("a").first();
      const resolved = client.url(link.attr("href"));
      if (!resolved) return;

      let parts: string[];
      try {
        parts = new URL(resolved).pathname.split("/").filter(Boolean).slice(1);
      } catch {
        return;
      }
      if (!parts.length) return;

      const chapterId = parts.join("/");
      const numMatch = CHAPTER_NUM_REGEX.exec(parts[parts.length - 1]);
      const number = numMatch ? Number.parseFloat(numMatch[1]) : undefined;

      const rawNum = link.find("span.pc-none").first().text().trim();
      const numLabel = rawNum && rawNum !== "Ch" ? rawNum : undefined;
      const volLabel = ownText(row.find("span.vol").first()) || undefined;
      const title = [numLabel, volLabel].filter(Boolean).join(" - ") || "Ch 0";
      const date = parseChapterDate(row.find("span.time").first().text());

      chapters.push({ id: chapterId, number, title, date });
    });

    return chapters;
  },

  async pages(client, chapterId) {
    const chapterPath = `/manga/${chapterId.replace(/^\/+|\/+$/g, "")}`;
    const $ = await client.html(chapterPath);
    if (isLicensed($)) return [];

    let scriptText = "";
    $("script").each((_, el) => {
      if (scriptText) return;
      const text = $(el).text();
      if (text.includes("var chapter_id")) scriptText = text;
    });
    if (!scriptText) return [];

    const cid = CHAPTER_ID_REGEX.exec(scriptText)?.[1];
    const imageCount = Number.parseInt(IMAGE_COUNT_REGEX.exec(scriptText)?.[1] ?? "0", 10);
    if (!cid || !Number.isFinite(imageCount) || imageCount <= 0) return [];

    const count = Math.min(imageCount, 500);
    const chapterUrl = client.url(chapterPath);
    const pages: string[] = [];

    for (let i = 1; i <= count; i++) {
      const ashxPath = `${chapterPath}/chapterfun.ashx${queryString({ cid, page: i })}&key=`;
      const { body } = await client.request(ashxPath, "*/*", undefined, {
        referer: chapterUrl,
        "x-requested-with": "XMLHttpRequest",
      });
      if (!body.trim()) continue;

      const unpacked = unpack(body);
      const host = IMAGE_HOST_REGEX.exec(unpacked)?.[1];
      const path = IMAGE_PATH_REGEX.exec(unpacked)?.[1];
      if (!host || !path) continue;

      const origin = host.startsWith("http")
        ? host
        : host.startsWith("//")
          ? `https:${host}`
          : `https:${host}`;
      pages.push(`${origin}${path}`);
    }

    return pages;
  },
});
