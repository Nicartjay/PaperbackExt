import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadMaidSamaMangaOnline = new MangaCatalogExtension({
  name: "Read Maid Sama Manga Online",
  baseUrl: "https://w14.maid-sama.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [{ title: "Maid Sama", url: "/" }],
  detailVariant: "openGraph",
  chapterSelector: "#ceo_latest_comics_widget-3 a[href]",
  pageSelector: ".entry-content img, .post-single-content img",
  pageHosts: ["blogger.googleusercontent.com", "bp.blogspot.com", "maid-sama.com"],
  chapterNumber: (name) => {
    const special = /Oneshot Special (\d+)/i.exec(name);
    return special ? 86 + Number(special[1]) / 100 : undefined;
  },
});
