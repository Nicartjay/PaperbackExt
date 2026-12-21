import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "ReadComicsOnline.lol",
  description: "ReadComicsOnline.lol - Next.js HTML/JSON source (readcomicsonline.lol). Converted from keiyoushi.",
  version: "1.4.1.1",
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
    { label: "HTML", textColor: "#FFFFFF", backgroundColor: "#37474F" },
  ],
  developers: [{ name: "nicartjay" }, { name: "keiyoushi" }],
} satisfies ExtensionInfo;
