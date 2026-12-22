import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Toonz",
  description: "Toonz - Next.js RSC source (toonz.to). Converted from keiyoushi.",
  version: "1.4.8.1",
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
    { label: "Next.js RSC", textColor: "#FFFFFF", backgroundColor: "#00695C" },
    { label: "Mature", textColor: "#FFFFFF", backgroundColor: "#C62828" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
