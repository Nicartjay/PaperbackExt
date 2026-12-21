import { ContentRating } from "@paperback/types";
import { ZinMangaArtExtension } from "../utils/zinmangaart/template";

export const ClanManhwa = new ZinMangaArtExtension({
  name: "ClanManhwa",
  baseUrl: "https://www.clanmanhwa.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
