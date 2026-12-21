import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadSakamotoDaysMangaOnline = new MangaCatalogExtension({
  name: "Read Sakamoto Days Manga Online",
  baseUrl: "https://ww2.readsakadays.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [
    { title: "Sakamoto Days", url: "/manga/sakamoto-days/" },
    { title: "Sakamoto Days Digital Colored Comics", url: "/manga/sakamoto-days-digital-colored-comics/" },
    { title: "Sakamoto Days: Assassin's Method", url: "/manga/sakamoto-days-assassins-method/" },
    { title: "Sakamoto Days Official Fan Book", url: "/manga/sakamoto-days-official-fan-book/" },
    { title: "Sakamoto Holidays", url: "/manga/sakamoto-holidays/" },
    { title: "Garaku", url: "/manga/garaku/" },
    { title: "Locker Room", url: "/manga/locker-room/" },
  ],
});
