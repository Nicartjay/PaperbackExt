import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";

export const FairiesVsTentacles = new PublicHtmlExtension({
  name: "Fairies vs Tentacles",
  baseUrl: "https://eldrikdgt.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  series: [
    { path: "/fvt/main/", title: "Fairies vs Tentacles", author: "Eldrik", image: "/fvt/wp-content/uploads/page-00.jpg" },
    { path: "/fvt/qna/", title: "Fairies vs Tentacles: Character Questions", author: "Eldrik", image: "/fvt/wp-content/uploads/question-1.jpg" },
  ],
  chapters: { link: "option[data-webcomic-url]", attribute: "data-webcomic-url" },
  pages: [["div.webcomic-media img", "src"]],
});
