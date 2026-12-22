import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Extra Fabulous Comics",
  description: "Extra Fabulous Comics - Wix Blog API source (www.extrafabulouscomics.com). Converted from keiyoushi.",
  version: "1.4.1.1",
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
    { label: "Public API", textColor: "#FFFFFF", backgroundColor: "#00695C" },
    { label: "Mature", textColor: "#FFFFFF", backgroundColor: "#C62828" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
