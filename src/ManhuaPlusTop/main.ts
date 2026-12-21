import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { load } from "cheerio";

class ManhuaPlusTopExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = this.getMangaShareUrl(chapter.chapterId);
    const $ = await this.fetchDocument(url);
    const id = /\bconst\s+CHAPTER_ID\s*=\s*(\d+)/.exec($("script").text())?.[1];
    if (!id) throw new Error("The reader did not provide a chapter ID.");
    const [response, data] = await Application.scheduleRequest({
      url: `${this.baseUrl}/ajax/image/list/chap/${id}`, method: "POST", body: "",
      headers: { accept: "application/json", "x-requested-with": "XMLHttpRequest", referer: url },
    });
    if (response.status >= 400) throw new Error(`Reader returned HTTP ${response.status}.`);
    const { html } = JSON.parse(Application.arrayBufferToUTF8String(data)) as { html?: string };
    const fragment = load(html ?? "");
    const pages = fragment("div.page-chapter > img").map((_, el) => pageImage(fragment(el), url)).get().filter(Boolean);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const ManhuaPlusTop = new ManhuaPlusTopExtension({
  name: "ManhuaPlus.top",
  baseUrl: "https://manhuaplus.top",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, title) => title ? `/search/${page}/?keyword=${encodeURIComponent(title)}`
      : `/all-manga/${page}/?sort=${order === "latest" ? "latest-updated" : "views"}`,
    card: "div.items div.item", link: "h3 a", cover: "div.image img",
    next: "ul.pagination li.active + li a", latest: true,
  },
  details: {
    title: "article#item-detail h1.title-detail", cover: "div.col-image img", synopsis: "div.detail-content p",
    author: "li.author p.col-xs-8 a", genres: "li.kind p.col-xs-8 a", status: "li.status p.col-xs-8",
  },
  chapters: { link: "div.list-chapter li.row:not(.heading) a", date: "div.col-xs-4" },
  pages: [],
});
