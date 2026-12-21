import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Magus Manga",
  description: "Magus Manga - Public API source (magustoon.org). Converted from keiyoushi.",
  version: "1.4.76.1",
  icon: "icon.png",
  language: "en",
  contentRating: ContentRating.EVERYONE,
  capabilities: [
    SourceIntents.DISCOVER_SECTION_PROVIDING,
    SourceIntents.SEARCH_RESULT_PROVIDING,
    SourceIntents.CHAPTER_PROVIDING,
    SourceIntents.SETTINGS_FORM_PROVIDING,
  ],
  badges: [
    { label: "Public API", textColor: "#FFFFFF", backgroundColor: "#AD1457" },
  ],
  developers: [
    { name: "nicartjay" },
    { name: "keiyoushi" },
  ],
} satisfies ExtensionInfo;
