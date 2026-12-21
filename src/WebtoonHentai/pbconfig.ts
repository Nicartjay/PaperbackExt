import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Webtoon Hentai (unoriginal)",
  description: "Webtoon Hentai (unoriginal) - HTML source (webtoonhentai.org). Converted from keiyoushi.",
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
    { label: "HTML", textColor: "#FFFFFF", backgroundColor: "#37474F" },
    { label: "Mature", textColor: "#FFFFFF", backgroundColor: "#C62828" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
