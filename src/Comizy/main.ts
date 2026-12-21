import { ContentRating } from "@paperback/types";
import { MangaKExtension } from "../utils/mangak/template";

export const Comizy = new MangaKExtension({
  name: "Comizy",
  baseUrl: "https://comizy.io",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
