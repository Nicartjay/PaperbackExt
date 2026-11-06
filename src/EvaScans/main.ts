import { Chapter, ContentRating, Form, SourceManga } from "@paperback/types";
import { MangaThemesiaExtension } from "../utils/mangathemesia/template";
import { EvaScansSettingsForm, getHidePaidChapters } from "./settings";

/**
 * Eva Scans is stock MangaThemesia again: the "premium" details layout that
 * upstream #18404 targeted is gone (the site's series directory also moved from
 * `/manga` to `/series`). What remains specific is the premium-chapter handling
 * of upstream #20045, below.
 */
class EvaScansExtension extends MangaThemesiaExtension {
  /**
   * Upstream #20045: premium chapters are rows whose anchor carries
   * `data-bs-target` / `data-coin` (they have no href). They are dropped when
   * the user hides premium chapters, otherwise listed with a lock.
   */
  override get chapterSelector(): string {
    const base = super.chapterSelector;
    if (!getHidePaidChapters()) return base;
    return base
      .split(",")
      .map((sel) => `${sel.trim()}:not(:has(a[data-bs-target], a[data-coin], .locked-badge))`)
      .join(", ");
  }

  override async getSettingsForm(): Promise<Form> {
    return new EvaScansSettingsForm();
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const chapters = await super.getChapters(sourceManga);
    if (getHidePaidChapters()) return chapters;

    // Locked rows have no href, so the template skips them. Re-read the page
    // and append them with upstream's `/?p=<id>` URL and a lock prefix.
    const slug = await this.resolveMangaSlug(sourceManga.mangaId);
    const $ = await this.fetchCheerio({
      url: `${this.baseUrl}/${this.mangaUrlDirectory}/${slug}`,
      method: "GET",
    });
    const locked: Chapter[] = [];
    $(super.chapterSelector).each((_, element) => {
      const el = $(element);
      const a = el.find("a").first();
      const isLocked =
        a.attr("data-bs-target") !== undefined ||
        a.attr("data-coin") !== undefined ||
        el.find(".locked-badge").length > 0;
      if (!isLocked || (a.attr("href") ?? "").length > 0) return;
      const id = a.attr("data-id");
      if (!id) return;
      const title = el.find(".chapternum").text().trim() || a.attr("data-title") || `Chapter ${el.attr("data-num") ?? ""}`.trim();
      const num = parseFloat(el.attr("data-num") ?? title.match(/(\d+(?:\.\d+)?)/)?.[1] ?? "0");
      locked.push({
        chapterId: `%3Fp%3D${id}`,
        sourceManga,
        title: `🔒 ${title}`,
        volume: 0,
        chapNum: Number.isFinite(num) ? num : 0,
        publishDate: this.parseDate(el.find(".chapterdate").first().text().trim()),
        langCode: this.langCode,
      });
    });
    return [...locked, ...chapters].sort((a, b) => b.chapNum - a.chapNum);
  }

}

export const EvaScans = new EvaScansExtension({
  name: "Eva Scans",
  baseUrl: "https://evascans.net",
  mangaUrlDirectory: "/series",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  seriesAltNameSelector: ".desktop-titles",
  // Site uses a custom reader with a camelCase ID.
  pageSelector: "div#readerArea img",
});
