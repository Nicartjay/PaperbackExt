import { ContentRating } from "@paperback/types";
import { PublicDataExtension, PublicDataClient, queryString, segment } from "../utils/public-data/template";
import { pageImage, sameSitePath } from "../utils/public-html/template";

const series = (id: string) => `/webtoon/${segment(id)}`;
async function document(c: PublicDataClient, id: string) { return c.html(series(id)); }

export const WebtoonClub = new PublicDataExtension({
  name: "WebtoonClub",
  baseUrl: "https://webtoonclub.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: true,
  sharePath: series,
  async list(c, page, order, search) {
    const url = `/webtoons${queryString({ page, search, sort: order === "latest" ? "latest" : "popular" })}`;
    const $ = await c.html(url);
    const items = $("a[href^='/webtoon/']:has(img[data-cover])").toArray().flatMap((node) => {
      const link = $(node), id = sameSitePath(link.attr("href"), c.url(url)).split("/")[2];
      return id ? [{ id, title: link.find("h3").text().trim(), cover: pageImage(link.find("img[data-cover]").first(), c.url(url)) }] : [];
    });
    return { items, next: $("a[aria-label='Go to next page']").length > 0 };
  },
  async details(c, id) {
    const $ = await document(c, id);
    type Book = { "@type": string; image?: string; author?: { name: string }[]; genre?: string[]; alternateName?: string[] };
    let book: Book | undefined;
    for (const node of $("script[type='application/ld+json']").toArray()) {
      try {
        const data = JSON.parse($(node).text()) as { "@graph"?: Book[] };
        book = data["@graph"]?.find((entry) => entry["@type"] === "Book");
        if (book) break;
      } catch { /* Ignore unrelated structured data. */ }
    }
    return { id, title: $("h1").first().text().trim(), cover: book?.image,
      author: book?.author?.map((entry) => entry.name).join(", "), genres: book?.genre,
      altTitles: book?.alternateName?.filter((name) => name !== "None"),
      synopsis: $("p.whitespace-pre-line").first().text().trim(), status: $("dt:contains(Status) + dd").first().text().trim(),
    };
  },
  async chapters(c, id) {
    const $ = await document(c, id);
    const value = $("[data-comic-id]").first().attr("data-comic-id");
    if (!value || !/^\d+$/.test(value)) throw new Error("Comic ID not found on the public series page.");
    const r = await c.json<{ chapters: { chapterNumber: string; slug: string; title?: string; date?: string }[] }>(`/api/comics/${value}/chapters`);
    return r.chapters.map((ch) => ({ id: ch.slug.replace(/^chapter-/, ""), title: ch.title, number: ch.chapterNumber, date: ch.date }));
  },
  async pages(c, id, slug) {
    const r = await c.next<{ images: { filename: string; sortOrder: number }[] }>(`${series(slug)}/chapter/${segment(id)}`,
      (obj) => "comicId" in obj && Array.isArray(obj.images));
    return r.images.sort((a, b) => a.sortOrder - b.sortOrder).map((image) => `/uploads/${image.filename.split("/").map(segment).join("/")}`);
  },
});
