import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const KaijiMangaOnline = new MangaCatalogExtension({
  name: "Kaiji Manga Online",
  baseUrl: "https://w9.kaijimanga.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "Kaiji", url: "/" }],
  detailVariant: "openGraph",
  chapterSelector: "#ceo_latest_comics_widget-3 a[href]",
  pageSelector: ".entry-content img, .post-single-content img",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com", "kaijimanga.com"],
  chapterNumber: (_name, id) => {
    const match = /(?:^|\/)(.+)-chapter-(\d+)$/.exec(id);
    if (!match) return undefined;
    const offsets: Record<string, number> = {
      "tobaku-mokushiroku-kaiji": 0,
      "tobaku-hakairoku-kaiji": 38,
      "tobaku-datenroku-kaiji": 172,
      kaiji: 303,
    };
    const number = Number(match[2]);
    if (number === 0) return 0;
    const offset = offsets[match[1]];
    return offset === undefined ? undefined : offset + number;
  },
});
