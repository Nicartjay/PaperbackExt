import { ContentRating } from "@paperback/types";
import { KeyoappExtension } from "../utils/keyoapp/template";

export const ArtLapsa = new KeyoappExtension({
  name: "Art Lapsa",
  baseUrl: "https://artlapsa.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  // Upstream: paid chapters carry either a Coin image or a star-circle icon.
  paidChapterSelector: "img[alt~=Coin], img[src*=star-circle]",
});
