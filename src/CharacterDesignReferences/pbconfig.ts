import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Character Design References",
  description: "Character Design References - Public API source (characterdesignreferences.com). Converted from keiyoushi.",
  version: "1.4.0.1",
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
    { label: "Public API", textColor: "#FFFFFF", backgroundColor: "#00695C" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
