import { ContentRating } from "@paperback/types";
import { PublicHtmlExtension } from "../utils/public-html/template";
import { queryString } from "../utils/public-data/template";


export const Rule34Comic = new PublicHtmlExtension({
  name: "Rule34Comic",
  baseUrl: "https://rule34comic.party",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  list: {
    path: (page, order, q) => {
      const common = { mode: "async", function: "get_block", sort_by: order === "popular" ? "album_viewed" : "post_date" };
      return q ? `/search/${queryString({ ...common, block_id: "list_albums_albums_list_search_result", q, from_albums: page })}`
        : `/${queryString({ ...common, block_id: "list_albums_most_recent_albums", from: page })}`;
    },
    card: "div.item.thumb:not(.adv-card) > a.th", link: "a", title: ".thumb_title", latest: true,
    next: ".pagination .item.next",
  },
  details: {
    title: "h1.album-hero__title", cover: "img.thumb:not(.lazy-load)",
    artist: ".album-meta-row:has(.album-meta-row__label:contains(Artists)) .album-meta-row__values a",
    genres: ".album-meta-row a.tag_item",
  },
  pages: [["a.item[href*='/get_image/']", "href"]],
  verifySingleChapter: true,
});
