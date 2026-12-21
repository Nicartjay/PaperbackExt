import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";

class HentaiFCExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = this.getMangaShareUrl(chapter.sourceManga.mangaId);
    const $ = await this.fetchDocument(url);
    const pages = $(".thumbs .wrap_item").map((_, el) => {
      const row = $(el);
      return sameSitePath(row.find("a[href]").first().attr("href"), url).split("?")[0] === chapter.chapterId
        ? pageImage(row.find("img").first(), url) : "";
    }).get().filter(Boolean);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const HentaiFC = new HentaiFCExtension({
  name: "HentaiFC",
  baseUrl: "https://hentaifc.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, _order, title) => title ? `/?search=${encodeURIComponent(title)}&search_by=title`
      : page > 1 ? `/page/${page}` : "/",
    card: "#book_list .wrap_item", link: "h3.title a", cover: ".wrap_img img", next: "a.next.page-numbers",
  },
  details: { title: "h1.heading", cover: ".thumbs .wrap_item img", author: ".d-cell.value.authors a.author", genres: ".genres a[href*='/tag/']" },
  chapters: {
    link: ".thumbs .wrap_item a[href]", number: (path) => Number(/\/c(\d+)$/.exec(path)?.[1]) || undefined,
    include: (path, gallery) => path.startsWith(`${gallery.replace(/\/$/, "")}/c`) && /\/c\d+$/.test(path),
  },
  pages: [],
});
