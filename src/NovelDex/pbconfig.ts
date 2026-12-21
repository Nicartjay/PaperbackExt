import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "NovelDex",
  description: "NovelDex - VineTheme source (noveldex.io). Converted from keiyoushi.",
  version: "1.4.12.1",
  icon: "icon.png",
  language: "en",
  contentRating: ContentRating.MATURE,
  capabilities: [
    SourceIntents.DISCOVER_SECTION_PROVIDING,
    SourceIntents.SEARCH_RESULT_PROVIDING,
    SourceIntents.CHAPTER_PROVIDING,
    SourceIntents.SETTINGS_FORM_PROVIDING,
  ],
  badges: [
    { label: "VineTheme", textColor: "#FFFFFF", backgroundColor: "#512DA8" },
    { label: "Mature", textColor: "#FFFFFF", backgroundColor: "#C62828" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
