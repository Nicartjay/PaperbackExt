import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "RuriDragon Manga Online",
  description: "RuriDragon Manga Online - SoloManga source (w2.ruridragon.com). Converted from keiyoushi.",
  version: "1.4.3.1",
  icon: "icon.png",
  language: "en",
  contentRating: ContentRating.EVERYONE,
  capabilities: [
    SourceIntents.DISCOVER_SECTION_PROVIDING,
    SourceIntents.SEARCH_RESULT_PROVIDING,
    SourceIntents.CHAPTER_PROVIDING,
    SourceIntents.CLOUDFLARE_BYPASS_PROVIDING,
    SourceIntents.SETTINGS_FORM_PROVIDING,
  ],
  badges: [
    { label: "SoloManga", textColor: "#FFFFFF", backgroundColor: "#37474F" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
