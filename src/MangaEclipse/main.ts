import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const MangaEclipse = new MadaraExtension({
  name: "Manga Eclipse",
  baseUrl: "https://mangaeclipse.com",
  contentRating: ContentRating.EVERYONE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
});
