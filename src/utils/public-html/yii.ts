import { PublicHtmlConfig, PublicHtmlExtension } from "./template";

type YiiConfig = Pick<PublicHtmlConfig, "name" | "baseUrl" | "contentRating" | "langCode"> & {
  mangaPath: string;
  popularPath?: string;
  searchParam?: string;
  madaraLayout?: boolean;
  pageSegment?: boolean;
};

export class YiiMangaExtension extends PublicHtmlExtension {
  constructor(config: YiiConfig) {
    const madara = config.madaraLayout === true;
    super({
      ...config,
      list: {
        path: (page, order, title) => {
          if (title) {
            const term = madara ? title.replace(/'/g, "’") : title;
            return `/search/?${config.searchParam ?? "s"}=${encodeURIComponent(term)}&page=${page}`;
          }
          if (madara) {
            const segment = config.pageSegment ? "/page" : "";
            const sort = order === "popular" ? "?orderby=trending" : "";
            return `/${config.popularPath ?? config.mangaPath}${segment}/${page}/${sort}`;
          }
          return order === "popular" && config.popularPath
            ? `/${config.popularPath}/page/${page}/?order=views`
            : `/page/${page}/`;
        },
        card: madara
          ? "div.page-item, div.page-item-detail, div.home-item, div.manga-item"
          : ".latest-list .latest-item, .list .list-item",
        link: madara ? "h3 a" : ".latest-right a:has(h3, h4), .item-title a",
        cover: madara ? "img" : ".latest-left img, .item-img img",
        next: madara ? "#blog-pager li.next a" : "#pagination li.next a",
        latest: madara || Boolean(config.popularPath),
        include: (path, title) => path.startsWith(`/${config.mangaPath}/`) &&
          (!madara || (!/-raw\/?$/i.test(path) && !/\sraw$/i.test(title))),
      },
      details: {
        title: "h1.main-info-title, .post-title h1, .manga-detail .info h1",
        cover: "img.img-cover, .summary_image img, .manga-detail .poster img",
        synopsis: ".short-desc-content, .dsct, .description-summary, .ss-manga, .post-content_item .entry-content",
        field: ($, label) => {
          const heading = $(
            ".main-info-list li > h5, .post-content_item .summary-heading > h5, " +
            ".post-content_item > b, .info-item > span.sh, .minfo",
          ).filter((_, node) => new RegExp(`^${label}(?:s|\\(s\\)|\\s*[-:])?$`, "i")
            .test($(node).clone().children().remove().end().text().trim())).first();
          const row = heading.closest("li, .post-content_item, .info-item, .minfo");
          const value = row.children().not("h5, .summary-heading, .sh, b")
            .map((_, el) => $(el).text().trim()).get().filter(Boolean).join(", ");
          return /^(?:updating|n\/a)$/i.test(value) ? "" : value;
        },
      },
      chapters: {
        link: "ul.chapter-list li a[href], ul.row-content-chapter li a[href], .list-items li.item a[href]",
        date: ".ct-update, .chapter-time, .item a > span:nth-child(2)",
      },
      pages: [[".reading-content img, .read-content img", "src"]],
    });
  }
}
