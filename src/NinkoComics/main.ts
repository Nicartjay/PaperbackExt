import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { PublicDataClient } from "../utils/public-data/template";

class NinkoComicsExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = this.getMangaShareUrl(chapter.chapterId);
    const $ = await this.fetchDocument(url);
    const path = sameSitePath($("[data-pages-url]").first().attr("data-pages-url"), url);
    if (!path) throw new Error("The reader did not expose pages for this chapter.");
    const client = new PublicDataClient(() => this.baseUrl);
    const { pages: data } = await client.json<{ pages: { url: string }[] }>(path);
    const pages = data.map((page) => client.url(page.url)).filter(Boolean);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const NinkoComics = new NinkoComicsExtension({
  name: "Ninko Comics",
  baseUrl: "https://ninkocomics.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  list: {
    path: (_page, order, title) => title ? `/search/?q=${encodeURIComponent(title)}`
      : `/comics/?sort=${order === "latest" ? "latest" : "popular"}`,
    card: "a.rk-poster[href^='/comic/']", link: "a", title: "span.line-clamp-2", latest: true,
  },
  details: { title: "h1", synopsis: "[data-clamp]", genres: "a[href^='/genre/']" },
  chapters: { link: "li[data-chapter-id] > a:not([data-unlock])", title: "span.min-w-0 > span" },
  pages: [],
});
