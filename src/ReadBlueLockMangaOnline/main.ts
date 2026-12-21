import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadBlueLockMangaOnline = new MangaCatalogExtension({
  name: "Read Blue Lock Manga Online",
  baseUrl: "https://ww3.bluelockread.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [
    { title: "Blue Lock", url: "/manga/blue-lock/" },
    { title: "Blue Lock: Episode Nagi", url: "/manga/blue-lock-episode-nagi/" },
    { title: "Another Blue Lock: Episode Omotesando", url: "/manga/another-blue-lock-episode-omotesando/" },
    { title: "Another Blue Lock: Episode Harajuku", url: "/manga/another-blue-lock-episode-harajuku/" },
    { title: "Blue Lock Full Color Selection", url: "/manga/blue-lock-full-color-selection/" },
    { title: "Blue Lock Character Book EGOIST BIBLE", url: "/manga/blue-lock-character-book-egoist-bible/" },
    { title: "Blue Lock Light Novel", url: "/manga/blue-lock-light-novel/" },
    { title: "Super Ball Girls", url: "/manga/super-ball-girls/" },
    { title: "Jagaaaaaan", url: "/manga/jagaaaaaan/" },
    { title: "Grashros", url: "/manga/grashros/" },
    { title: "We Did It", url: "/manga/bokutachi-ga-yarimashita/" },
    { title: "Billion Dogs", url: "/manga/billion-dogs/" },
    { title: "Like God Says", url: "/manga/kamisama-no-iutoori/" },
    { title: "As The Gods Will - The Second Series", url: "/manga/kamisama-no-iutoori-ii/" },
    { title: "As The Gods Will Zero", url: "/manga/kamisama-no-iutoori-0/" },
    { title: "Dolly Kill Kill", url: "/manga/dolly-kill-kill/" },
    { title: "Tesla Note", url: "/manga/tesla-note/" },
    { title: "Invisible Joe", url: "/manga/invisible-joe/" },
    { title: "Embers", url: "/manga/embers/" },
    { title: "Aoku Somero", url: "/manga/aoku-somero/" },
  ],
});
