import { ContentRating } from "@paperback/types";
import { KeyoappLivewireExtension } from "../utils/keyoapp/livewire";

export const KitsuneDawn = new KeyoappLivewireExtension({
  name: "Kitsune Dawn",
  baseUrl: "https://kitsunedawn.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  paidChapterSelector: "img[alt~='Coin'], img[src*='star-circle']",
  omitPaidChapters: true,
});
