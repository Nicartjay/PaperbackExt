import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const KaliScanOrg = new MadaraExtension({
  name: "KaliScan.org (unoriginal)",
  baseUrl: "https://kaliscan.org",
  contentRating: ContentRating.MATURE,
  publicPagesOnly: true,
  langCode: "🇬🇧",
  useNewChapterEndpoint: true,
});
