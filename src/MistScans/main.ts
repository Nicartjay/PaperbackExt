import { ContentRating } from "@paperback/types";
import { KeyoappV2Extension } from "../utils/keyoapp/v2";

export const MistScans = new KeyoappV2Extension({
  name: "Mist Scans",
  baseUrl: "https://mistscans.to",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
