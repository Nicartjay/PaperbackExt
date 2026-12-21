import { ContentRating } from "@paperback/types";
import { MangaCatalogExtension } from "../utils/mangacatalog/template";

export const ReadBleachMangaOnline = new MangaCatalogExtension({
  name: "Read Bleach Manga Online",
  baseUrl: "https://ww7.readbleachmanga.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  mangaList: [
    { title: "Bleach", url: "/manga/bleach/" },
    { title: "Bleach Digital Colored Comics", url: "/manga/bleach-digital-colored-comics/" },
    { title: "Bleach: The Unforgivens", url: "/manga/bleach-the-unforgivens/" },
    { title: "Bleach: Can't Fear Your Own World", url: "/manga/bleach-cant-fear-your-own-world/" },
    { title: "Bleach Unmasked Short Stories", url: "/manga/bleach-unmasked-short-stories/" },
    { title: "Bleach One Shot: Burn the Witch", url: "/manga/bleach-one-shot-burn-the-witch/" },
    { title: "Zombie Powder", url: "/manga/zombie-powder/" },
  ],
});
