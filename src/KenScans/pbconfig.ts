import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Ken Scans",
  description: "Ken Scans - Renascans API source (kencomics.com). Converted from keiyoushi.",
  version: "1.4.40.1",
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
    { label: "Renascans", textColor: "#FFFFFF", backgroundColor: "#AD1457" },
  ],
  developers: [
    { name: "nicartjay" },
    { name: "keiyoushi" },
  ],
} satisfies ExtensionInfo;
