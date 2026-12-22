import { ContentRating } from "@paperback/types";
import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode } from "domhandler";
import { findRscObject } from "../utils/nextjs-rsc/flight";
import {
  nextModel,
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
  type PublicChapter,
  type PublicSeries,
} from "../utils/public-data/template";

interface ReaderPage {
  ordinal: number;
  url: string;
}

interface ReaderChapter {
  edition?: unknown;
  pages: ReaderPage[];
}

function ownText(el: Cheerio<AnyNode>): string {
  return el
    .contents()
    .filter((_, node) => node.type === "text")
    .text()
    .trim();
}

// React streams late Suspense content into hidden `S:n` divs and moves each
// one before its `template#P:n` placeholder on the client.
function resolveStreamedSegments($: CheerioAPI): CheerioAPI {
  $('template[id^="P:"]').each((_, element) => {
    const placeholder = $(element);
    const id = placeholder.attr("id");
    if (!id) return;
    const segmentEl = $(`[id="S:${id.slice(2)}"]`);
    if (!segmentEl.length) return;
    placeholder.before(segmentEl.contents());
    placeholder.remove();
    segmentEl.remove();
  });
  return $;
}

async function fetchDocument(client: PublicDataClient, path: string): Promise<CheerioAPI> {
  return resolveStreamedSegments(await client.html(path));
}

function extractSeriesId(href: string | undefined, client: PublicDataClient): string | undefined {
  const resolved = client.url(href);
  if (!resolved) return undefined;
  try {
    const parts = new URL(resolved).pathname.split("/").filter(Boolean);
    return parts.length >= 2 && parts[0] === "series" ? parts[1] : undefined;
  } catch {
    return undefined;
  }
}

function relativePath(href: string | undefined, client: PublicDataClient): string | undefined {
  const resolved = client.url(href);
  if (!resolved) return undefined;
  try {
    const url = new URL(resolved);
    return `${url.pathname}${url.search}`;
  } catch {
    return undefined;
  }
}

function capitalize(value: string): string {
  return value ? `${value[0].toUpperCase()}${value.slice(1)}` : value;
}

function parseEditionChapters($: CheerioAPI, client: PublicDataClient): PublicChapter[] {
  const chapters: PublicChapter[] = [];
  $("ol.chapter-list > li:has(a[data-edition])").each((_, element) => {
    const row = $(element);
    const link = row.find("a[data-edition]").first();
    const id = relativePath(link.attr("href"), client);
    if (!id) return;

    const rawTitle = ownText(link.find(".chapter-title").first());
    const numAttr = row.attr("data-number");
    const num = numAttr !== undefined ? Number.parseFloat(numAttr) : NaN;
    const edition = link.attr("data-edition")?.trim();
    const date = link.find("time").first().attr("datetime")?.trim() || undefined;

    chapters.push({
      id,
      number: Number.isFinite(num) ? num : undefined,
      title: rawTitle || undefined,
      date,
      group: edition ? capitalize(edition) : undefined,
    });
  });
  return chapters;
}

async function collectEdition(
  client: PublicDataClient,
  firstDoc: CheerioAPI,
  startUrl: string,
): Promise<PublicChapter[]> {
  const chapters: PublicChapter[] = [];
  const visited = new Set<string>([startUrl]);
  let doc = firstDoc;

  for (let page = 0; page < 50; page++) {
    chapters.push(...parseEditionChapters(doc, client));
    const nextHref = doc(".chapter-results nav.pagination a.pagination-step")
      .filter((_, el) => doc(el).text().includes("Next"))
      .first()
      .attr("href");
    const nextUrl = client.url(nextHref);
    if (!nextUrl || visited.has(nextUrl)) break;
    visited.add(nextUrl);
    doc = await fetchDocument(client, nextUrl);
  }

  return chapters;
}

function isReaderChapterModel(obj: Record<string, unknown>): boolean {
  return "edition" in obj && Array.isArray(obj.pages);
}

export const PornhwaDBReader = new PublicDataExtension({
  name: "PornhwaDB Reader",
  baseUrl: "https://pornhwareader.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  rateLimit: { numberOfRequests: 3, bufferInterval: 1 },
  sharePath: (id) => `/series/${segment(id)}`,

  async list(client, page, order, query) {
    const trimmed = query.trim();
    const path = `/browse${queryString({
      sort: order === "popular" ? "read" : undefined,
      q: order === "search" && trimmed ? trimmed : undefined,
      page,
    })}`;
    const $ = await fetchDocument(client, path);

    const items: PublicSeries[] = [];
    $("article.cover-card:has(h3.cover-title a)").each((_, element) => {
      const card = $(element);
      const link = card.find("h3.cover-title a").first();
      const id = extractSeriesId(link.attr("href"), client);
      const title = link.text().trim();
      if (!id || !title) return;
      items.push({
        id,
        title,
        cover: client.url(card.find("img").first().attr("src")),
        sharePath: `/series/${segment(id)}`,
      });
    });

    const next =
      $("nav.pagination a.pagination-step").filter((_, el) =>
        $(el).text().includes("Next"),
      ).length > 0;
    return { items, next };
  },

  async details(client, id) {
    const $ = await fetchDocument(client, `/series/${segment(id)}`);
    const main = $("section.series-main").first();
    if (!main.length) throw new Error("The source did not provide details for this series.");

    const canonicalId = extractSeriesId($('link[rel="canonical"]').attr("href"), client) ?? id;
    const title = main.find("h1#series-title").first().text().trim() || canonicalId;
    const cover = main.find(".series-cover img").first().attr("src");
    const author =
      main
        .find("p.credits > span")
        .filter((_, el) => ownText($(el)).includes("Story"))
        .find("a")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
        .join(", ") || undefined;
    const artist =
      main
        .find("p.credits > span")
        .filter((_, el) => ownText($(el)).includes("Art"))
        .find("a")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
        .join(", ") || undefined;
    const genres = main
      .find('ul[aria-label="Genres"] a')
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);
    const status =
      main
        .find("dt")
        .filter((_, el) => ownText($(el)).includes("Status"))
        .next("dd")
        .first()
        .text()
        .trim() || undefined;
    const synopsis = main.find(".synopsis > p").first().text().trim();
    const altTitles = main
      .find("dt")
      .filter((_, el) => ownText($(el)).includes("Also known as"))
      .nextAll("dd")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);

    return {
      id: canonicalId,
      title,
      cover,
      author,
      artist,
      synopsis,
      status,
      genres,
      altTitles,
      sharePath: `/series/${segment(canonicalId)}`,
    };
  },

  async chapters(client, id) {
    const startPath = `/series/${segment(id)}`;
    const firstDoc = await fetchDocument(client, startPath);
    const otherEditionUrls = [
      ...new Set(
        firstDoc(".edition-switch a:not([aria-current])")
          .map((_, el) => client.url(firstDoc(el).attr("href")))
          .get()
          .filter(Boolean),
      ),
    ];

    const editions: PublicChapter[][] = [
      await collectEdition(client, firstDoc, client.url(startPath)),
    ];
    for (const editionUrl of otherEditionUrls) {
      if (editionUrl === client.url(startPath)) continue;
      editions.push(await collectEdition(client, await fetchDocument(client, editionUrl), editionUrl));
    }

    // Chapters without a number keep the position of the chapter above them in their edition.
    const positioned: { position: number; chapter: PublicChapter }[] = [];
    for (const editionChapters of editions) {
      let position = Number.MAX_VALUE;
      for (const chapter of editionChapters) {
        if (typeof chapter.number === "number" && chapter.number >= 0) {
          position = chapter.number;
        }
        positioned.push({ position, chapter });
      }
    }

    positioned.sort((a, b) => b.position - a.position);
    return positioned.map((entry) => entry.chapter);
  },

  async pages(client, chapterId) {
    const { body } = await client.request(chapterId, "text/html");
    const model = /^\s*[0-9a-f]+:/i.test(body)
      ? findRscObject(body, isReaderChapterModel)
      : nextModel(body, isReaderChapterModel);
    if (!model) throw new Error("The public page did not contain chapter image data.");

    const pages = (model as unknown as ReaderChapter).pages ?? [];
    return [...pages]
      .filter((p) => p && typeof p.url === "string" && p.url.trim().length > 0)
      .sort((a, b) => (Number(a.ordinal) || 0) - (Number(b.ordinal) || 0))
      .map((p) => p.url);
  },
});
