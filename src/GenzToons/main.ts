import { ContentRating } from "@paperback/types";
import { KeyoappV2Extension } from "../utils/keyoapp/v2";

export const GenzToons = new KeyoappV2Extension({
  name: "Genz Toons",
  baseUrl: "https://genztoons.net",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
});
