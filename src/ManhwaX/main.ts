import { ContentRating, Chapter, ChapterDetails } from "@paperback/types";
import { PublicHtmlExtension, sameSitePath, pageImage } from "../utils/public-html/template";
import { PublicDataClient, queryString, segment } from "../utils/public-data/template";

class ManhwaXExtension extends PublicHtmlExtension {
  override async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const [, slug, episode] = chapter.chapterId.split("/").filter(Boolean);
    if (!slug || !episode) throw new Error("Invalid chapter path.");
    const client = new PublicDataClient(() => this.baseUrl);
    const result = await client.json<{ images: string[] }>(`/api/chapter/${segment(slug)}/${segment(episode)}`);
    const pages = (result.images ?? []).flatMap((src) => {
      const url = client.url(src);
      return url && /^https?:\/\//.test(url) ? [client.url(`/api/img${queryString({ url })}`)] : [];
    });
    if (!pages.length) throw new Error("No publicly available image pages were found.");
    return { id: chapter.chapterId, mangaId: chapter.sourceManga.mangaId, pages };
  }
}

export const ManhwaX = new ManhwaXExtension({
  name: "ManhwaX (unoriginal)",
  baseUrl: "https://manhwax.pro",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, q) => `/manga-list${queryString({ page, q, sort: order === "popular" ? "popular" : undefined })}`,
    card: ".hx-grid a.hx-card", link: "a", title: ".hx-title", next: "a[rel=next]", latest: true,
  },
  details: { title: "h1.wt-title", cover: ".wt-cover img", synopsis: "p.wt-desc" },
  chapters: { link: ".wt-chapters a.wt-ch", title: ".wt-ch-t" },
  pages: [],
});
