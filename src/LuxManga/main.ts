import { ContentRating } from "@paperback/types";
import { createWorksExtension } from "../utils/public-data/works";

export const LuxManga = createWorksExtension({
  name: "LuxManga", baseUrl: "https://luxmanhwa.com",
  contentRating: ContentRating.EVERYONE, langCode: "🇬🇧", mode: "lux",
});
