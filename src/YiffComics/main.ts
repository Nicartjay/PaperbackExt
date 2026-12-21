import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { PublicDataClient, queryString } from "../utils/public-data/template";

class YiffComicsExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const client = new PublicDataClient(() => this.baseUrl);
    const data = await client.next<{ prefix: string; pages: { m: string }[] }>(chapter.chapterId,
      (obj) => typeof obj.prefix === "string" && Array.isArray(obj.pages));
    const pages = data.pages.map((page) => client.url(data.prefix + page.m)).filter(Boolean);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const YiffComics = new YiffComicsExtension({
  name: "Yiff Comics (unoriginal)",
  baseUrl: "https://yiff-comics.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, q) => q ? `/search/${queryString({ q, page })}` : `/${queryString({ page })}`,
    card: "main a[href^='/yiff/']:has(img)", link: "a", title: "p", next: "a[aria-label='Next page']",
  },
  details: { title: "article h1", artist: "article a[href^='/artist/']", genres: "article a[href^='/orientation/'], article a[href^='/genre/']" },
  pages: [],
});
