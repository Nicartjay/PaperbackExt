import { ContentRating } from "@paperback/types";
import { createWorksExtension } from "../utils/public-data/works";

export const ArvenScans = createWorksExtension({
  name: "Arven Scans", baseUrl: "https://arventoons.com",
  contentRating: ContentRating.EVERYONE, langCode: "🇬🇧", mode: "arven",
});
