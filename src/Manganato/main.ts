import { ContentRating } from "@paperback/types";
import { MangaBoxExtension } from "../utils/mangabox/template";

export const Manganato = new MangaBoxExtension({
  name: "Manganato",
  baseUrl: "https://www.saiyanmanga.com",
  mirrors: [
    "https://www.saiyanmanga.com",
    "https://www.nelomanga.net",
    "https://www.manganato.gg",
    "https://www.natomanga.com",
  ],
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
