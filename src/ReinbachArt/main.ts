import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import {
  PublicDataClient,
  PublicDataExtension,
  queryString,
} from "../utils/public-data/template";

const AUTHOR = "Reinbach";
const TRW_SLUG = "this-romantic-world";
const PER_PAGE = 100;
const MAX_PAGES = 20;
const GENRES = ["Adult", "Comedy", "Romance", "School Life", "Slice of Life"];
const CHAPTER_TITLE_REGEX = /^\s*chapter\b/i;
const CHAPTER_CATEGORY_REGEX = /\bchapter\b/i;
const IMG_TAG_REGEX = /<img[^>]*>/i;
const DATA_SRC_REGEX = /data-src="([^"]+)"/i;
const SRC_REGEX = /\ssrc="([^"]+)"/i;

interface Rendered {
  rendered: string;
}

interface WpCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
  parent: number;
  link: string;
}

interface WpPostMarker {
  id: number;
  date: string;
  title: Rendered;
  link: string;
}

interface WpPostPage {
  id: number;
  title: Rendered;
  content: Rendered;
}

interface WpContent {
  content: Rendered;
}

const slugByCategory = new Map<string, string>();

function unescapeHtml(html: string): string {
  return load(html).text();
}

function isStoryCategory(category: WpCategory): boolean {
  return (
    category.parent === 0 &&
    category.count > 1 &&
    category.link.trim().length > 0 &&
    !/uncategor/i.test(category.name) &&
    !CHAPTER_CATEGORY_REGEX.test(category.name)
  );
}

function extractImageUrl(html: string): string | undefined {
  const tag = IMG_TAG_REGEX.exec(html)?.[0];
  if (!tag) return undefined;
  const raw = DATA_SRC_REGEX.exec(tag)?.[1] ?? SRC_REGEX.exec(tag)?.[1];
  if (!raw) return undefined;
  const cleaned = raw.replace(/&amp;/g, "&").replace(/&#038;/g, "&");
  return cleaned.startsWith("http") ? cleaned : undefined;
}

function parseWpUtcMillis(raw: string): number {
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(raw) ? raw : `${raw}Z`;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? 0 : ms;
}

function formatWpUtcDate(epochMillis: number): string {
  const date = new Date(epochMillis);
  return date.toISOString().slice(0, 19);
}

function wpApi(client: PublicDataClient, route: string): string {
  return `${client.baseUrl}/wp-json/wp/v2/${route}`;
}

async function coverFor(
  client: PublicDataClient,
  categoryId: number,
): Promise<string | undefined> {
  const url =
    wpApi(client, "posts") +
    queryString({
      categories: categoryId,
      per_page: 1,
      orderby: "date",
      order: "asc",
      _fields: "content",
    });
  const posts = await client.cachedJson<WpContent[]>(url, 300);
  const content = posts[0]?.content.rendered;
  return content ? extractImageUrl(content) : undefined;
}

async function descriptionFor(
  client: PublicDataClient,
  slug: string,
  title: string,
): Promise<string> {
  if (slug === TRW_SLUG) {
    try {
      const url =
        wpApi(client, "pages") +
        queryString({ slug: "characters", _fields: "content" });
      const pages = await client.cachedJson<WpContent[]>(url, 300);
      const html = pages[0]?.content.rendered;
      if (html) {
        const $ = load(html);
        const paragraphs: string[] = [];
        $("p").each((_, el) => {
          const text = $(el).text().trim();
          if (text) paragraphs.push(text);
        });
        const intro: string[] = [];
        for (const p of paragraphs) {
          if (/^let/i.test(p)) break;
          intro.push(p);
        }
        if (intro.length > 0) return intro.join("\n\n");
      }
    } catch {
      // Fall back to default blurb if the characters page is unavailable.
    }
  }
  return `${title} is an adult webcomic written and drawn by ${AUTHOR}, published page by page at ${client.baseUrl}.`;
}

export const ReinbachArt = new PublicDataExtension({
  name: "Reinbach Art",
  baseUrl: "https://reinbachart.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: false,
  rateLimit: { numberOfRequests: 2, bufferInterval: 1 },
  sharePath: (id) => {
    const slug = slugByCategory.get(id);
    return slug ? `/category/${encodeURIComponent(slug)}/` : `/category/${encodeURIComponent(id)}/`;
  },
  async list(client, page, _order, query) {
    if (page > 1) return { items: [], next: false };
    const url =
      wpApi(client, "categories") +
      queryString({
        per_page: PER_PAGE,
        orderby: "count",
        order: "desc",
        _fields: "id,name,slug,count,parent,link",
      });
    const categories = await client.json<WpCategory[]>(url);
    const term = query.trim().toLowerCase();
    const genreMatch =
      term.length > 0 && GENRES.some((g) => g.toLowerCase().includes(term));

    const matched = categories.filter((cat) => {
      if (!isStoryCategory(cat)) return false;
      const title = unescapeHtml(cat.name);
      return !term || title.toLowerCase().includes(term) || genreMatch;
    });

    const items = await Promise.all(
      matched.map(async (cat) => {
        const id = String(cat.id);
        slugByCategory.set(id, cat.slug);
        return {
          id,
          title: unescapeHtml(cat.name),
          cover: await coverFor(client, cat.id),
          genres: GENRES,
          sharePath: `/category/${encodeURIComponent(cat.slug)}/`,
        };
      }),
    );
    return { items, next: false };
  },
  async details(client, id) {
    const categoryId = Number(id);
    if (!Number.isFinite(categoryId)) {
      throw new Error("Invalid Reinbach Art category ID.");
    }
    const category = await client.json<WpCategory>(
      wpApi(client, `categories/${categoryId}`),
    );
    const title = unescapeHtml(category.name);
    slugByCategory.set(id, category.slug);
    return {
      id,
      title,
      cover: await coverFor(client, categoryId),
      author: AUTHOR,
      artist: AUTHOR,
      status: "Ongoing",
      genres: GENRES,
      synopsis: await descriptionFor(client, category.slug, title),
      sharePath: `/category/${encodeURIComponent(category.slug)}/`,
    };
  },
  async chapters(client, id) {
    const categoryId = Number(id);
    if (!Number.isFinite(categoryId)) return [];
    const url =
      wpApi(client, "posts") +
      queryString({
        categories: categoryId,
        search: "Chapter",
        per_page: PER_PAGE,
        orderby: "date",
        order: "asc",
        _fields: "id,date,title,link",
      });
    const posts = await client.json<WpPostMarker[]>(url);
    const markers = posts
      .filter((post) =>
        CHAPTER_TITLE_REGEX.test(unescapeHtml(post.title.rendered)),
      )
      .sort((a, b) => parseWpUtcMillis(a.date) - parseWpUtcMillis(b.date));

    return markers
      .map((post, index) => ({
        // Encode the marker timestamp alongside the post id so page fetching
        // does not need an extra lookup request per chapter open.
        id: `${post.id}:${post.date}`,
        title: unescapeHtml(post.title.rendered),
        number: index + 1,
        date: parseWpUtcMillis(post.date),
      }))
      .reverse();
  },
  async pages(client, chapterId, mangaId) {
    const categoryId = Number(mangaId);
    if (!Number.isFinite(categoryId)) {
      throw new Error("Invalid Reinbach Art category ID.");
    }
    const sep = chapterId.indexOf(":");
    const postId = sep >= 0 ? chapterId.slice(0, sep) : chapterId;
    let rawDate = sep >= 0 ? chapterId.slice(sep + 1) : "";
    if (!rawDate) {
      const marker = await client.json<{ date: string }>(
        wpApi(client, `posts/${encodeURIComponent(postId)}`) +
          queryString({ _fields: "date" }),
      );
      rawDate = marker.date;
    }

    const startMillis = parseWpUtcMillis(rawDate);
    if (!startMillis) {
      throw new Error("Invalid chapter date; refresh the chapter list.");
    }
    const after = formatWpUtcDate(startMillis - 1000);
    const imageUrls: string[] = [];
    let firstBatch = true;
    let done = false;

    for (let page = 1; page <= MAX_PAGES && !done; page++) {
      const url =
        wpApi(client, "posts") +
        queryString({
          categories: categoryId,
          after,
          per_page: PER_PAGE,
          page,
          orderby: "date",
          order: "asc",
          _fields: "id,title,content",
        });
      const posts = await client.json<WpPostPage[]>(url);
      for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        const title = unescapeHtml(post.title.rendered);
        if (CHAPTER_TITLE_REGEX.test(title)) {
          if (firstBatch && i === 0) {
            const img = extractImageUrl(post.content.rendered);
            if (img) imageUrls.push(img);
            continue;
          }
          done = true;
          break;
        }
        const img = extractImageUrl(post.content.rendered);
        if (img) imageUrls.push(img);
      }
      firstBatch = false;
      if (posts.length < PER_PAGE) break;
    }

    return imageUrls;
  },
});
