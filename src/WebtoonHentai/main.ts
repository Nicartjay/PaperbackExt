import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { PublicDataClient, queryString, segment } from "../utils/public-data/template";

class WebtoonHentaiExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const [, slug, episode] = chapter.chapterId.split("/").filter(Boolean);
    if (!slug || !episode) throw new Error("Invalid chapter path.");
    const c = new PublicDataClient(() => this.baseUrl);
    const data = await c.json<{ pages: string[] }>(`/api-proxy/v1/chapter${queryString({ url: `https://manhwa18.cc/webtoon/${segment(slug)}/${segment(episode)}` })}`);
    const pages = (data.pages ?? []).flatMap((url) => /^https?:\/\//i.test(url) ? [c.url(`/api-proxy/v1/imgproxy${queryString({ url })}`)] : []);
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const WebtoonHentai = new WebtoonHentaiExtension({
  name: "Webtoon Hentai (unoriginal)",
  baseUrl: "https://webtoonhentai.org",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, q) => `${q ? "/search" : order === "latest" ? "/" : "/popular"}${queryString({ page, q })}`,
    card: ".grid a.card", link: "a", title: ".title", next: "a[rel=next]", latest: true,
  },
  details: { title: ".series-info h1", cover: ".series-cover img", synopsis: ".series-info .desc p" },
  chapters: { link: ".chap-grid a.chap", title: ".name", number: (path) => Number(/chapter-(\d+(?:\.\d+)?)/.exec(path)?.[1]) || undefined },
  pages: [],
});
