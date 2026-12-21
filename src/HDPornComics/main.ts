import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const HDPornComics = new PublicHtmlExtension({
  name: "HD Porn Comics",
  baseUrl: "https://hdporncomics.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order) => `${page > 1 ? `/page/${page}/` : "/"}${order === "latest" ? "?sort=update" : ""}`,
    card: "div[id^=post-].hentry", link: "a[href]", title: "h2", next: "a.next",
    latest: true, searchAttribute: "",
  },
  details: {
    title: "h1", author: "a[href*='/artist/'][rel=tag], a[href*='/manhwa_author/']",
    artist: "a[href*='/manhwa_artist/']", genres: "a[href*='/tag/'][rel=tag]", synopsis: "#summary",
    cover: "figure[itemprop=associatedMedia] img, img[src*='/cover/']",
  },
  chapters: {
    link: "#allChapters > div a", date: "span",
    oneShotWhen: "figure[itemprop=associatedMedia] a[itemprop=contentUrl]",
  },
  pages: [["#imageContainer img", "src"], ["figure[itemprop=associatedMedia] a[itemprop=contentUrl]", "href"]],
});
