import { ContentRating } from "@paperback/types";
import { KeyoappV2Extension } from "../utils/keyoapp/v2";

export const KaizenScan = new KeyoappV2Extension({
  name: "Kaizen Scan",
  baseUrl: "https://kaizenscan.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
