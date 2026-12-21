import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadKagurabachiMangaOnline = new MangaCatalogExtension({
  name: "Read Kagurabachi Manga Online",
  baseUrl: "https://ww2.readkagurabachimanga.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [
    { title: "Kagurabachi", url: "/manga/kagurabachi/" },
    { title: "Enten", url: "/manga/enten/" },
    { title: "Chain", url: "/manga/chain/" },
    { title: "Roku no Meiyaku", url: "/manga/roks-death-testament/" },
    { title: "Madogiwa de Amu", url: "/manga/knitting-by-the-window/" },
    { title: "Farewell! Cherry Boy!", url: "/manga/farewell-cherry-boy/" },
  ],
});
