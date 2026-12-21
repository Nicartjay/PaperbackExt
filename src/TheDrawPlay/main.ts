import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const TheDrawPlay = new PublicHtmlExtension({
  name: "The Draw Play",
  baseUrl: "https://www.thedrawplay.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  series: [{
    path: "/archive/",
    title: "The Draw Play",
    author: "Dave Rappoccio",
    image: "/wp-content/uploads/2025/09/cropped-SiteLogo.png",
    synopsis: "A webcomic about American football and the NFL.",
  }],
  chapters: { link: "td.archive-title > a", reverse: true },
  pages: [["#comic img, .post-content .entry img", "src"]],
});
