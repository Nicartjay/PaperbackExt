import { Chapter, ContentRating, SourceManga } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

class LuminareTranslationsExtension extends PublicHtmlExtension {
  constructor() {
    super({
      name: "Luminare Translations",
      baseUrl: "https://luminaretranslations.com",
      contentRating: ContentRating.EVERYONE,
      langCode: "🇬🇧",
      list: {
        path: () => "/series/",
        card: "a.s-card[data-type=manga]",
        link: "a.s-card",
        title: ".name",
        cover: ".cover img",
        include: (path) => /^\/series\/[^/]+\/?$/.test(path),
        searchAttribute: "data-search",
        sortAttribute: (order) => order === "popular" ? "data-views" : "data-updated",
        latest: true,
      },
      details: {
        title: ".series-info h1",
        cover: ".series-cover img",
        synopsis: "#synopsis .text",
        genres: ".series-info .tag-row a",
        field: ($, label) => {
          return $(".series-side dl.facts > div").filter((_, el) =>
            $(el).find("dt").text().trim().toLowerCase() === label,
          ).find("dd").first().text().trim();
        },
      },
      pages: [["#r-content img[data-src]", "data-src"]],
    });
  }

  protected override idFromPath(path: string): string {
    return path.replace(/^\/series\//, "").replace(/\/+$/, "");
  }

  override getMangaShareUrl(mangaId: string): string {
    const id = mangaId.replace(/^\/+/, "");
    const path = id.startsWith("series/") ? id : `series/${id}`;
    return super.getMangaShareUrl(path.includes("/", "series/".length) ? path : `${path}/`);
  }

  override async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const $ = await this.fetchDocument(this.getMangaShareUrl(sourceManga.mangaId));
    const slug = this.idFromPath(`/series/${sourceManga.mangaId.replace(/^\/?series\//, "")}`);
    const baseUrl = super.getMangaShareUrl("").replace(/\/$/, "");
    const chapters = new Map<string, Chapter>();
    $("#vols li[data-id]").each((_, element) => {
      const row = $(element);
      const id = row.attr("data-id");
      if (!id || !/^\d+$/.test(id) || chapters.has(id)) return;
      const raw = row.attr("data-text")?.trim().split(/\s+/).pop();
      const number = Number(raw);
      const name = row.find(".ttl").first().text().trim();
      const volume = row.parent().attr("id") === "vol-all" ? ""
        : row.closest(".volume").find(".vol-head .name").first().text().trim();
      chapters.set(id, {
        chapterId: `${slug}/${id}`,
        sourceManga,
        chapNum: Number.isFinite(number) ? number : -1,
        title: [volume, name].filter(Boolean).join(" - "),
        volume: 0,
        langCode: "🇬🇧",
      });
    });

    // WordPress exposes upload dates separately from the HTML rows.
    const ids = [...chapters.keys()];
    for (let index = 0; index < ids.length; index += 100) {
      try {
        const batch = ids.slice(index, index + 100).join(",");
        const [response, data] = await Application.scheduleRequest({
          url: `${baseUrl}/wp-json/wp/v2/chapter?include=${batch}&per_page=100&_fields=id,date_gmt`,
          method: "GET",
        });
        if (response.status >= 400) break;
        const rows = JSON.parse(Application.arrayBufferToUTF8String(data)) as { id: number; date_gmt?: string }[];
        for (const row of rows) {
          const chapter = chapters.get(String(row.id));
          if (!chapter || !row.date_gmt) continue;
          const date = new Date(`${row.date_gmt}Z`);
          if (!Number.isNaN(date.getTime())) chapter.publishDate = date;
        }
      } catch {
        break; // Dates are optional; keep the chapter list if the metadata API is unavailable.
      }
    }
    return [...chapters.values()].sort((a, b) => b.chapNum - a.chapNum);
  }
}

export const LuminareTranslations = new LuminareTranslationsExtension();
