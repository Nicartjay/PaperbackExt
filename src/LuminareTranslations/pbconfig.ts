import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Luminare Translations",
  description:
    "Luminare Translations - HTML source (luminaretranslations.com). Converted from keiyoushi.",
  version: "1.4.3.4",
  icon: "icon.png",
  language: "en",
  contentRating: ContentRating.EVERYONE,
  capabilities: [
    SourceIntents.DISCOVER_SECTION_PROVIDING,
    SourceIntents.SEARCH_RESULT_PROVIDING,
    SourceIntents.CHAPTER_PROVIDING,
    SourceIntents.SETTINGS_FORM_PROVIDING,
  ],
  badges: [],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
