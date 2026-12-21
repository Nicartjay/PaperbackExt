import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { queryString } from "../utils/public-data/template";
import { resolveWebUrl } from "../utils/public-html/template";

class HentaiForceExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const url = this.getMangaShareUrl(chapter.chapterId).replace(/\/+$/, "") + "/1";
    const $ = await this.fetchDocument(url);
    const data = /readerPages\s*=\s*JSON\.parse\(atob\("([A-Za-z0-9+/=]+)"/.exec($("script").text())?.[1];
    if (!data) throw new Error("The reader did not embed its page list.");
    const decoded = Application.base64Decode(data);
    const readerData = JSON.parse(typeof decoded === "string" ? decoded : Application.arrayBufferToUTF8String(decoded)) as {
      baseUriImg: string; pages: Record<string, { l: string; f: string }>;
    };
    const pages = Object.entries(readerData.pages).sort(([a], [b]) => Number(a) - Number(b))
      .map(([, page]) => resolveWebUrl(readerData.baseUriImg.replace("%c", page.l).replace("%s", page.f), url)).filter(Boolean);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const HentaiForce = new HentaiForceExtension({
  name: "HentaiForce",
  baseUrl: "https://hentaiforce.net",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, q) => q ? `/search${queryString({ q, page })}`
      : order === "popular" ? `/language/english/popular${page > 1 ? `/${page}` : ""}` : page > 1 ? `/page/${page}` : "/",
    card: ".listing-galleries-container .gallery:has(.gallery-name a[href*='/view/'])", link: ".gallery-name a", cover: ".gallery-thumb img",
    next: ".pagination a[rel=next]", latest: true,
  },
  details: { title: "#gallery-main-info h1", cover: "#gallery-main-cover img", genres: ".tag-container:contains(Tags:) a.tag-btn" },
  pages: [],
});
