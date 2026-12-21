import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadIchiTheWitchMangaOnline = new MangaCatalogExtension({
  name: "Read Ichi the Witch Manga Online",
  baseUrl: "https://ww2.readichithewitch.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [
    { title: "Ichi the Witch", url: "/manga/ichi-the-witch/" },
  ],
});
