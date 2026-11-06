# Paperback Extensions

A repository of community manga/manhua/comic extensions for
[Paperback](https://github.com/Paperback-iOS/app) **v0.9**.

Sources are converted from the
[keiyoushi Tachiyomi extensions](https://github.com/keiyoushi/extensions-source).
Each upstream theme framework (Madara, MangaThemesia, Keyoapp, Iken, MangaHub,
HeanCms, ZeistManga, MMRCMS, and many more) is reimplemented once as a shared
TypeScript template, and every source built on that framework is generated from
it. A number of sources that don't share a framework (e.g. Mangago,
WeebCentral, MangaPill, MangaFreak, MangaKatana, Manga Demon, TCB Scans, Flame
Comics) are fully self-contained.

> [!IMPORTANT]
> **Not all sources have been tested.** These extensions are plain conversions
> of the keiyoushi Tachiyomi extensions, so while many work, some may be broken,
> incomplete, or out of date. If you find a source that isn't working, please
> [open an issue](../../issues) describing the problem (source name, what you
> did, and what went wrong). I maintain this in my spare time, so I'll get to
> fixes when I have free time — thanks for your patience and for helping improve
> the repository.

> [!NOTE]
> **Only sources that already exist in keiyoushi will be added here.** This
> repository is a port of the keiyoushi Tachiyomi extensions, not a place for
> brand-new sources. If a source exists in keiyoushi but isn't available here
> yet, please [open an issue](../../issues) to request it and I'll work on
> converting it.

### Features

- **Discover, search, details, chapters and pages** for every source.
- **Search sorting** — frameworks that support server-side ordering expose a
  sort dropdown (e.g. Madara: Relevance, Latest, A-Z, Rating, Trending, Most
  Views, New).
- **Advanced search filters** — author, artist, release year, status, type,
  adult content, genre condition, etc., depending on what the upstream
  framework supports.
- **Per-source settings** — every source has a settings form with a
  **base-URL override**, so you can point it at a new domain if the site moves
  without waiting for an update. Some frameworks add extra toggles (e.g.
  "show locked/paid chapters", "show adult content", image quality, a separate
  API-URL override).
- **Cloudflare challenge handling** via the bypass interceptor.
- **Source badges** in the extension list (the framework name, e.g. `Madara`,
  `Iken`, `MangaHub`, plus `Mature` for NSFW sources).

## Installation

### One-tap (recommended)

On the device that has Paperback (v0.9 or newer) installed, open the
installation page and tap **Add Repository to Paperback**, then confirm the
prompt:

**https://nicartjay.github.io/PaperbackExt/0.9/stable/**

The page lists every source — you can also tap individual sources and use the
**Install** button to add just the ones you want.

### Manual

If the one-tap link doesn't work, add the repository by hand:

1. Open Paperback (v0.9 or newer).
2. Go to **Settings → Extensions → Add Repository**.
3. Paste this URL:

   ```
   https://nicartjay.github.io/PaperbackExt/0.9/stable/
   ```

4. Install the sources you want and enjoy reading.

> Some sources sit behind Cloudflare. The first time you open them
> Paperback may show a Cloudflare challenge in a webview — solve it once and
> the cookies are stored for subsequent requests.

### Changing a source's domain

If a site moves to a new domain, open the source's **settings** (gear icon on
the source page) and set a **Base URL override**. The source will use your
override instead of the built-in domain until you reset it. Self-hosted
frameworks (e.g. Monochrome Custom, Bakkin Self-hosted) rely on this to point at
your own server.

## Contributing

Contributions are welcome — anyone can help fix a broken source or keep sources
up to date. You don't need write access; just fork the repo, make your change,
and open a pull request against `0.9/stable`. See
**[CONTRIBUTING.md](CONTRIBUTING.md)** for the full workflow (project layout,
version bumping, type-checking, and the stray-`.js` cleanup step).

If you've found a broken source but can't fix it yourself, please
[open an issue](../../issues) — a source name, the exact error, and an HTTP log
(Charles/Pulse) help a lot.

## Frameworks

The repository implements **24 shared theme frameworks** plus standalone
sources. Each framework lives under `src/utils/<framework>/` and is reused by
every source built on it.

| Framework | Style | Sources | Notes |
| --------- | ----- | ------: | ----- |
| Madara | HTML | 87 | WordPress theme; `mangaSubString` / `useNewChapterEndpoint` per source |
| MangaThemesia | HTML | 18 | Flat chapter URLs; `?title=&page=&order=` browse |
| Keyoapp | HTML | 15 | Homepage popular + client-side search; CSS background-image thumbs; `KeyoappV2` variant for the rebuilt sites |
| MangaCatalog | HTML | 13 | Single-franchise sites with hardcoded title lists |
| Iken | JSON | 7 | `{apiUrl}/api/query|post|chapter`; locked-chapter toggle |
| VineTheme | JSON/RSC | 5 | `/api/series` browse + Next.js flight payload for details/pages |
| MangaHub | GraphQL | 11 | Shared `api.mghcdn.com/graphql` with `x-mhub-access` key |
| guya | JSON | 3 | `get_all_series` blob |
| manga18 | HTML | 3 | Base64-encoded page list |
| mangabox | HTML/JSON | 3 | Mirror list + chapter JSON API |
| MangaK | JSON/RSC | 2 | `api.<host>` search API + Next.js flight payloads |
| HeanCms | JSON | 2 | `query`/`series`/`chapter`; paid-chapter toggle |
| MangAdventure | JSON | 2 | `api/v2` series/chapters/pages |
| Bakkin | JSON | 2 | Single `main.php` catalog blob |
| FoolSlide | HTML | 2 | POST search; `var pages = [...]` page list |
| EroMuse | HTML | 2 | Recursive NSFW album crawler |
| EZManhwa | JSON | 2 | `api/v1` on a separate API host |
| ManhwaZ | HTML | 1 | Madara-like |
| Monochrome | JSON | 2 | Dual base-URL + API-URL override |
| HotComics | HTML | 1 | Age-gate cookie; configurable browse list |
| MangaReader | HTML | 1 | Zoro-style two-step AJAX page fetch |
| Liliana | HTML | 1 | Two-step AJAX page fetch |
| ZeistManga | JSON/HTML | 1 | Blogger feed + HTML hybrid |
| MMRCMS | HTML | 1 | MyMangaReaderCMS |

Plus several standalone sources (not built on a shared framework):
**Mangago** (AES-decrypted image list + grid-descrambled
images, unscrambled in-process via Paperback's canvas polyfill),
**WeebCentral**, **MangaPill**, **MangaFreak**,
**MangaKatana**, **Manga Demon**, **TCB Scans**, **Flame Comics**,
**AllManga**, **MangaGeko**, **Batcave**,
**MangaHere**, **AsuraScans**, **ComicK Fanmade**, **VyvyManga**,
**Temple Scan**, **ReadAllComics**, **MangaBolt**, **Manhwa18**,
**Oppai Stream**, **Comivex**, **MangaCloud**,
**Honkai Impact 3rd**, **New Manhwa**,
**Manhwalike**, **ScansGG**, **ToonHey**, **Kappa Beast**, **AsiaToon**,
**StoneScape**, **Swords Comic**,
**MangaDot**, **XoManga**, **One Punch Man Online**, **Clone Manga**,
**Alpha Manga**, **Paradise Scans**, **ManhwaZ**, **Manga Drama**,
**HentaiSco**, **Renascans**, **Sacachispa**, **NexComic**, **Nuvia Toon**,
**Milftoon**, **Mahouirexnohentaikarte**, **The Duck Webcomics** and **Oglaf**.

## Available Sources

**356** sources are currently published. Sources marked **Mature** contain
adult/NSFW content (192 Mature, 164 Everyone).

These are conversions of the keiyoushi extensions, so a source may be broken,
incomplete, or out of date. Where a source is known to have a problem or a
limitation, it is called out in the **Note** column. If you hit a broken source,
please [open an issue](../../issues).

| Source | Version | Content | Note |
| ------ | ------- | ------- | ---- |
| 18 Porn Comic | 1.4.3.3 | Mature |  |
| 1Manga.co | 1.4.40.1 | Mature |  |
| 8Muses | 1.4.3.3 | Mature |  |
| Akaza Scans | 1.4.32.3 | Everyone |  |
| AllManga | 1.4.31.1 | Mature |  |
| AllPornComic | 1.4.61.1 | Mature |  |
| AllPornComic.io | 1.4.58.1 | Mature |  |
| Alpha Manga | 1.4.3.1 | Everyone |  |
| AP Comics | 1.4.58.1 | Mature |  |
| Aqua Manga | 1.4.74.1 | Everyone |  |
| Arc-Relight | 1.4.16.3 | Everyone | Server down — arc-relight.com’s TLS certificate expired (Jun 22, 2026; Let’s Encrypt E7). iOS rejects the handshake (NSURLErrorDomain -1200 / errSSLClosedAbort -9802); curl/openssl confirm “certificate has expired”. Affects all clients, not just Paperback. Will re-test once the cert is renewed. |
| Arena Scans | 1.4.32.4 | Everyone |  |
| Art Lapsa | 1.4.32.1 | Everyone |  |
| AsiaToon | 1.4.3.1 | Mature |  |
| Asmodeus Scans | 1.4.28.1 | Everyone |  |
| Assorted Scans | 1.4.18.3 | Everyone |  |
| Asura Scans | 1.4.71.1 | Everyone |  |
| Athrea Scans | 1.4.33.4 | Mature |  |
| Atsumaru | 1.4.26.1 | Mature |  |
| aurora | 1.4.5.1 | Everyone |  |
| Bakkin | 1.4.7.3 | Everyone |  |
| Bakkin Self-hosted | 1.4.7.3 | Everyone |  |
| BatCave | 1.4.14.1 | Everyone |  |
| Battle In 5 Seconds After Meeting | 1.4.59.1 | Everyone |  |
| Bbato | 1.4.3.1 | Mature |  |
| BookWalker | 1.4.7.3 | Mature |  |
| Borat Scans | 1.4.58.1 | Everyone |  |
| BrainRotComics | 1.4.61.1 | Everyone |  |
| Broccoli Soup | 1.4.1.3 | Everyone |  |
| Bun Manga | 1.4.58.1 | Everyone |  |
| buttsmithy | 1.4.4.3 | Mature |  |
| Clone Manga | 1.4.3.3 | Everyone |  |
| Clown Corps | 1.4.3.3 | Everyone |  |
| Cocomic | 1.4.60.1 | Mature |  |
| Collected Curios | 1.4.2.3 | Everyone |  |
| Comic Asura | 1.4.34.5 | Mature |  |
| ComicHubFree | 1.4.3.3 | Everyone |  |
| ComicK Fanmade | 1.4.4.1 | Mature |  |
| ComicLand | 1.4.1.3 | Mature |  |
| Comivex | 1.4.3.3 | Everyone |  |
| Comix | 1.4.62.1 | Mature | Scanlation group shown in each chapter title, e.g. [Group]. |
| Coolmic | 1.4.4.3 | Mature |  |
| Cucumber Manga | 1.4.58.1 | Mature |  |
| Cutie Comics | 1.4.5.3 | Mature |  |
| Cyanide & Happiness | 1.4.5.3 | Everyone |  |
| Danke fürs Lesen | 1.4.7.3 | Mature |  |
| Dark Legacy Comics | 1.4.1.3 | Everyone |  |
| Dark Science | 1.4.1.3 | Everyone |  |
| Darths & Droids | 1.4.2.3 | Everyone |  |
| Death Toll Scans | 1.4.7.1 | Everyone |  |
| Decadence Scans | 1.4.60.1 | Mature |  |
| Digital Comic Museum | 1.4.4.3 | Everyone |  |
| Diva Scans | 1.4.34.1 | Mature |  |
| Doujin.io - J18 | 1.4.5.1 | Mature |  |
| Doujins | 1.4.6.3 | Mature |  |
| DragonTea | 1.4.63.1 | Everyone |  |
| Drake Scans | 1.4.57.1 | Everyone |  |
| Dynasty | 1.4.31.2 | Mature |  |
| Eggporncomics | 1.4.3.3 | Mature |  |
| El Goonish Shive | 1.4.2.3 | Everyone |  |
| Elan School | 1.4.1.3 | Everyone |  |
| Elf Toon | 1.4.34.5 | Everyone |  |
| emaqi | 1.4.3.1 | Mature |  |
| Eris Scans | 1.4.24.1 | Mature |  |
| Ero18x | 1.4.58.1 | Mature |  |
| Erofus | 1.4.3.3 | Mature |  |
| Eva Scans | 1.4.35.4 | Everyone |  |
| Existential Comics | 1.4.5.3 | Everyone |  |
| EZmanga | 1.4.62.3 | Everyone |  |
| Flame Comics | 1.4.50.3 | Everyone |  |
| FlameScans.lol | 1.4.53.3 | Everyone |  |
| Frieren Online | 1.4.58.1 | Everyone |  |
| GakaMangas | 1.4.58.1 | Everyone |  |
| GalaxyDegenScans | 1.4.62.1 | Mature |  |
| GEDE Comix | 1.4.58.1 | Mature |  |
| Gensura | 1.4.3.3 | Mature |  |
| Genz Toons | 1.4.57.1 | Everyone |  |
| GingeRTooN | 1.4.58.1 | Mature |  |
| GirlsTop | 1.4.1.3 | Mature |  |
| Goda | 1.4.4.1 | Everyone |  |
| Gone with the Blastwave | 1.4.4.1 | Everyone |  |
| Gourmet Scans | 1.4.58.1 | Mature |  |
| Grim Scans | 1.4.24.1 | Everyone |  |
| Grrl Power Comic | 1.4.5.3 | Everyone |  |
| Gunnerkrigg Court | 1.4.3.3 | Everyone |  |
| Guya | 1.4.25.3 | Everyone |  |
| Hachirumi | 1.4.7.3 | Mature |  |
| Hades Scans | 1.4.33.4 | Everyone |  |
| Hentai3z.CC | 1.4.3.3 | Mature |  |
| Hentai4Free | 1.4.58.1 | Mature |  |
| HentaiHere | 1.4.7.4 | Mature |  |
| HentaiKisu | 1.4.1.3 | Mature |  |
| HentaiKun | 1.4.2.1 | Mature |  |
| HentaiNexus | 1.4.21.1 | Mature |  |
| HentaiRead | 1.4.62.3 | Mature |  |
| HentaiRead.io | 1.4.2.1 | Mature |  |
| HentaiSco | 1.4.57.1 | Mature |  |
| HentaiTnT | 1.4.7.2 | Mature |  |
| HentaiXComic | 1.4.58.1 | Mature |  |
| HentaiXDickgirl | 1.4.58.1 | Mature |  |
| HentaiXYuri | 1.4.58.1 | Mature |  |
| Hentara | 1.4.3.3 | Mature |  |
| Hijala Scans | 1.4.29.1 | Everyone |  |
| Hiperdex | 1.4.91.1 | Mature |  |
| Hive Scans | 1.4.73.1 | Everyone |  |
| Hiveworks Comics | 1.4.12.3 | Everyone |  |
| HM2D | 1.4.60.1 | Mature |  |
| Honkai Impact 3rd | 1.4.4.2 | Everyone |  |
| HotComics | 1.4.3.3 | Mature |  |
| Hyakuro Translations | 1.4.2.1 | Mature |  |
| I Roved Out | 1.4.5.3 | Mature |  |
| I'm An Evil God | 1.4.7.4 | Everyone |  |
| InfinityScans | 1.4.16.1 | Mature |  |
| J-Novel | 1.4.4.3 | Everyone |  |
| Jinmangas | 1.4.59.1 | Mature |  |
| K Manga | 1.4.8.1 | Everyone | Only unlocked/free chapters tested; rented/purchased chapters require logging in (region-locked to Japan). |
| Kaizen Scan | 1.4.24.1 | Mature | Coin-locked (paid) chapters can’t be opened — purchase required on the site. |
| Kappa Beast | 1.4.33.3 | Mature |  |
| Kayn Scans | 1.4.40.1 | Everyone |  |
| keenspot | 1.4.3.3 | Everyone |  |
| Ken Scans | 1.4.39.1 | Everyone |  |
| Kewn Scans | 1.4.25.1 | Everyone |  |
| Kill Six Billion Demons | 1.4.6.3 | Everyone |  |
| King of Shojo | 1.4.32.4 | Mature |  |
| KingComiX | 1.4.3.1 | Mature |  |
| Kissmanga.in | 1.4.62.1 | Mature |  |
| Kodansha | 1.4.2.1 | Mature |  |
| KokoMangas | 1.4.60.1 | Mature |  |
| KSGroupScans | 1.4.58.1 | Mature |  |
| Kun Manga Online | 1.4.61.1 | Mature |  |
| KuraManga | 1.4.4.1 | Mature |  |
| Lagoon Scans | 1.4.32.4 | Everyone |  |
| Leslie&Victims | 1.4.2.3 | Everyone |  |
| LHTranslation | 1.4.59.1 | Everyone |  |
| Lily Manga | 1.4.65.1 | Mature |  |
| LinkManga | 1.4.58.1 | Mature |  |
| Loading Artist | 1.4.3.3 | Everyone |  |
| Lua Scans | 1.4.54.1 | Everyone |  |
| Luminare Translations | 1.4.3.3 | Everyone |  |
| Luna Toons | 1.4.25.1 | Mature |  |
| LustToon | 1.4.4.1 | Mature |  |
| Madara Scans | 1.4.35.4 | Everyone |  |
| MadaraDex | 1.4.63.1 | Mature |  |
| Madokami | 1.4.19.1 | Everyone | Needs HTTP Basic account credentials. |
| Magus Manga | 1.4.75.1 | Everyone |  |
| Mahouirexnohentaikarte | 1.4.57.1 | Mature |  |
| Manga 18x | 1.4.59.1 | Mature |  |
| Manga Dass | 1.4.60.1 | Mature |  |
| Manga Demon | 1.4.20.3 | Everyone |  |
| Manga District | 1.4.76.1 | Mature |  |
| Manga Drama | 1.4.52.3 | Mature |  |
| Manga Trend | 1.4.32.4 | Everyone |  |
| Manga-Bay | 1.4.5.1 | Mature |  |
| Manga.uno | 1.4.3.1 | Mature |  |
| Manga18.Club | 1.4.3.3 | Mature |  |
| Manga18Free | 1.4.59.1 | Mature |  |
| Manga18fx | 1.4.61.1 | Mature |  |
| Mangabat | 1.4.26.1 | Mature |  |
| MangaBolt | 1.4.1.4 | Everyone |  |
| Mangack | 1.4.2.3 | Everyone |  |
| MangaCloud | 1.4.8.3 | Everyone |  |
| MangaDE | 1.4.2.1 | Mature |  |
| MangaDot | 1.4.29.1 | Mature |  |
| Mangaforfree.com | 1.4.60.1 | Mature |  |
| MangaFox | 1.4.9.4 | Mature |  |
| MangaFox.fun | 1.4.40.1 | Mature |  |
| Mangafreak | 1.4.15.3 | Mature |  |
| Mangafree | 1.4.58.1 | Mature |  |
| MangaGeko | 1.4.34.3 | Mature |  |
| MangaGG | 1.4.62.1 | Mature |  |
| Mangago | 1.4.45.1 | Mature |  |
| MangaHe | 1.4.58.1 | Mature |  |
| Mangahere | 1.4.24.4 | Mature | Page images load slowly — each page URL must be fetched and de-obfuscated via a separate sequential request. |
| MangaHere.onl | 1.4.40.1 | Mature |  |
| MangaHub | 1.4.50.1 | Mature |  |
| MangaK | 1.4.37.1 | Mature |  |
| Mangakakalot | 1.4.28.1 | Mature |  |
| Mangakakalot.fun | 1.4.40.1 | Mature |  |
| MangaKatana | 1.4.12.4 | Mature |  |
| MangaLix | 1.4.3.1 | Mature |  |
| MangaManiacs | 1.4.58.1 | Mature |  |
| Mangamo | 1.4.9.1 | Everyone |  |
| Manganato | 1.4.25.1 | Mature |  |
| MangaNel | 1.4.40.1 | Mature |  |
| MangaNow | 1.4.6.1 | Mature |  |
| MangaOnline.fun | 1.4.40.1 | Mature |  |
| MangaOwl.io (unoriginal) | 1.4.59.1 | Mature |  |
| MangaPanda.onl | 1.4.40.1 | Everyone |  |
| MangaPill | 1.4.9.3 | Mature |  |
| MangaRead.org | 1.4.61.1 | Mature |  |
| MangaReader.site | 1.4.40.1 | Everyone |  |
| Mangasushi | 1.4.61.1 | Everyone |  |
| Mangatellers | 1.4.7.1 | Everyone |  |
| MangaToday | 1.4.40.1 | Mature |  |
| Mangatown | 1.4.10.4 | Mature |  |
| MangaYi | 1.4.3.1 | Everyone |  |
| Manhua Plus | 1.4.66.1 | Everyone |  |
| Manhua Zonghe | 1.4.59.1 | Mature |  |
| ManhuaFast.net (unoriginal) | 1.4.52.3 | Everyone |  |
| ManhuaHot | 1.4.58.1 | Everyone |  |
| Manhuanext | 1.4.59.1 | Everyone |  |
| ManhuaPlus (unoriginal) | 1.4.5.3 | Everyone |  |
| ManhuaTop | 1.4.58.1 | Mature |  |
| ManhuaUS | 1.4.63.1 | Everyone |  |
| Manhwa Comics | 1.4.58.1 | Mature |  |
| Manhwa Reads | 1.4.58.1 | Mature |  |
| Manhwa Toon | 1.4.60.1 | Mature |  |
| Manhwa18 | 1.4.14.3 | Mature |  |
| Manhwa68 | 1.4.61.1 | Mature |  |
| ManhwaBuddy | 1.4.3.3 | Mature |  |
| ManhwaDen | 1.4.58.1 | Mature |  |
| Manhwalike | 1.4.3.3 | Mature |  |
| ManhwaManhua | 1.4.58.1 | Mature |  |
| ManhwaNex | 1.4.58.1 | Everyone |  |
| ManhwaRead | 1.4.2.1 | Mature |  |
| Manhwatop | 1.4.60.1 | Mature |  |
| ManhwaZ | 1.4.44.1 | Mature |  |
| ManhwaZone | 1.4.1.3 | Mature |  |
| Megatokyo | 1.4.4.3 | Everyone |  |
| Mehgazone | 1.4.2.3 | Mature |  |
| MeiToon | 1.4.24.1 | Everyone |  |
| Mgread.io | 1.4.7.1 | Mature |  |
| Milftoon | 1.4.59.1 | Mature |  |
| Mist Scans | 1.4.25.1 | Everyone |  |
| MLBB Lore | 1.4.1.3 | Everyone |  |
| Monochrome Custom | 1.4.6.3 | Everyone |  |
| Monochrome Scans | 1.4.5.3 | Everyone |  |
| Multporn | 1.4.6.3 | Mature |  |
| MurimScan | 1.4.51.1 | Mature | Paid (VIP) chapters can’t be opened — they require purchase/login on the site. |
| MyAdultComics | 1.4.1.3 | Mature |  |
| MyHentaiComics | 1.4.4.3 | Mature |  |
| MyHentaiGallery | 1.4.10.3 | Mature |  |
| New Manhwa | 1.4.36.1 | Mature |  |
| NexComic | 1.4.32.4 | Mature |  |
| NineHentai | 1.4.6.3 | Mature |  |
| Nuvia Toon | 1.4.4.1 | Everyone |  |
| Nux Scans | 1.4.2.3 | Everyone |  |
| Nyanu Kafe | 1.4.25.1 | Everyone |  |
| Nyx Scans | 1.4.33.1 | Everyone |  |
| OctopusManga | 1.4.58.1 | Mature |  |
| Oglaf | 1.4.4.3 | Mature |  |
| Oh Joy Sex Toy | 1.4.3.3 | Mature |  |
| Omega Scans | 1.4.53.1 | Mature |  |
| Omoi | 1.4.2.4 | Mature |  |
| One Punch Man Online | 1.4.2.3 | Everyone |  |
| OneManga.info | 1.4.41.1 | Mature |  |
| Only The Best Hentai | 1.4.1.3 | Mature |  |
| oots | 1.4.3.3 | Everyone |  |
| Oppai Stream | 1.4.5.3 | Mature |  |
| Orchisasia | 1.4.58.1 | Mature |  |
| Orion Scans | 1.4.29.1 | Everyone |  |
| Paradise Scans | 1.4.24.1 | Mature |  |
| Paritehaber | 1.4.59.1 | Mature |  |
| Patch Friday | 1.4.2.3 | Everyone |  |
| Petrotechsociety | 1.4.58.1 | Mature |  |
| Philia Scans | 1.4.59.3 | Everyone |  |
| PornComix | 1.4.49.3 | Mature |  |
| Qi Scans | 1.4.26.3 | Everyone |  |
| Questionable Content | 1.4.10.3 | Everyone |  |
| Rackus | 1.4.39.4 | Everyone |  |
| Rage Scans | 1.4.34.3 | Everyone |  |
| Randowiz | 1.4.2.3 | Everyone |  |
| Raven Scans | 1.4.37.3 | Mature |  |
| Read Attack on Titan Shingeki no Kyojin Manga | 1.4.14.3 | Everyone |  |
| Read Berserk Manga | 1.4.9.3 | Everyone |  |
| Read Black Clover Manga Online | 1.4.8.5 | Everyone |  |
| Read Chainsaw Man Manga Online | 1.4.10.3 | Mature |  |
| Read Comics Online | 1.4.15.3 | Everyone |  |
| Read Fairy Tail & Edens Zero Manga Online | 1.4.10.3 | Everyone |  |
| Read Horimiya Online | 1.4.3.1 | Everyone |  |
| Read Jujutsu Kaisen Manga Online | 1.4.10.3 | Everyone |  |
| Read Kingdom Manga Online | 1.4.9.3 | Everyone |  |
| Read Nanatsu no Taizai 7 Deadly Sins Manga Online | 1.4.11.3 | Everyone |  |
| Read One Piece Manga Online | 1.4.9.3 | Everyone |  |
| Read One-Punch Man Manga Online | 1.4.9.3 | Everyone |  |
| Read Solo Leveling Manga Manhwa Online | 1.4.11.3 | Everyone |  |
| Read Tokyo Ghoul Re & Tokyo Ghoul Manga Online | 1.4.12.3 | Everyone |  |
| Read Vagabond Manga | 1.4.1.3 | Everyone |  |
| ReadAllComics | 1.4.8.1 | Everyone |  |
| Real Life Comics | 1.4.3.3 | Everyone |  |
| ReiManga | 1.4.9.1 | Mature |  |
| Renascans | 1.4.30.1 | Everyone |  |
| Revival Scans | 1.4.2.1 | Mature |  |
| Rinko Comics | 1.4.2.3 | Everyone |  |
| RitharScans | 1.4.30.1 | Everyone |  |
| Rizz Comic | 1.4.46.3 | Everyone |  |
| RokariComics | 1.4.34.4 | Everyone |  |
| Rolia Scan | 1.4.9.3 | Everyone |  |
| Rose Squad Scans | 1.4.59.1 | Mature |  |
| S2Manga | 1.4.63.1 | Mature |  |
| Sabrina Online | 1.4.2.3 | Everyone |  |
| SACACHISPA | 1.4.3.1 | Mature |  |
| Sana Scans | 1.4.29.1 | Everyone |  |
| Saturday Morning Breakfast Comics | 1.4.2.3 | Everyone |  |
| ScansGG | 1.4.3.1 | Mature |  |
| Schlock Mercenary | 1.4.2.3 | Everyone |  |
| Scythe Scans | 1.4.40.4 | Everyone |  |
| Setsu Scans | 1.4.62.1 | Everyone |  |
| SilentQuill | 1.4.35.2 | Mature |  |
| Siren Scans | 1.4.25.1 | Everyone |  |
| Sleepy Translations | 1.4.59.1 | Everyone |  |
| Solar and Sundry | 1.4.2.3 | Everyone |  |
| SpyFakku | 1.4.16.3 | Mature |  |
| StoneScape | 1.4.50.3 | Everyone |  |
| Sunshine Butterfly Scans | 1.4.39.4 | Mature |  |
| SUPER MEGA | 1.4.4.3 | Everyone |  |
| Swords Comic | 1.4.5.3 | Everyone |  |
| Tapas | 1.4.24.5 | Mature | Locked/paywalled chapters can’t be opened — purchase required. |
| TCB Scans | 1.4.12.3 | Everyone |  |
| Team Shadowi | 1.4.4.1 | Mature |  |
| Temple Scan | 1.4.67.1 | Mature |  |
| The Blank | 1.4.57.3 | Mature |  |
| The Duck Webcomics | 1.4.5.1 | Mature |  |
| The Property of Hate | 1.4.7.1 | Everyone |  |
| Thunderscans | 1.4.33.3 | Everyone |  |
| TimelessToons | 1.4.25.1 | Everyone |  |
| TodayManga | 1.4.5.1 | Mature |  |
| ToonGod | 1.4.63.1 | Mature |  |
| ToonHey | 1.4.2.3 | Mature |  |
| Toonily | 1.4.77.1 | Mature |  |
| Toonily.me | 1.4.7.1 | Mature | Re-platformed upstream — the source moved off MadTheme onto the new shared **MangaK** theme and its domain changed from `toonily.me` to `toontop.io`. Both `toontop.io` and its `api.toontop.io` search endpoint answer every non-browser request with Cloudflare HTTP 403 (`Just a moment…`), so the port can only be exercised through Paperback's Cloudflare bypass on-device. Will re-test once verified on a device. |
| Toonizy | 1.4.59.1 | Mature |  |
| Top Manhua | 1.4.65.1 | Mature |  |
| TopManhua.fan | 1.4.59.1 | Mature |  |
| TopManhua.net | 1.4.58.1 | Mature |  |
| TritiniaScans | 1.4.62.1 | Everyone |  |
| Valir Scans | 1.4.31.1 | Everyone |  |
| vgperson | 1.4.9.1 | Everyone |  |
| Violet Scans | 1.4.37.4 | Everyone |  |
| Vision Haze | 1.4.2.1 | Everyone |  |
| Vixen Logic | 1.4.2.1 | Mature |  |
| VIZ | 1.4.31.1 | Everyone | Free chapters only; full library is region-gated (US). |
| Vortex Scans | 1.4.91.1 | Everyone |  |
| Voyce.Me | 1.4.9.1 | Everyone |  |
| VyvyManga | 1.4.46.1 | Mature |  |
| War For Rayuba | 1.4.5.1 | Everyone |  |
| Webcomics | 1.4.12.1 | Everyone |  |
| Webdex Scans | 1.4.55.1 | Everyone |  |
| WebNovel | 1.4.15.1 | Everyone |  |
| WebtoonScan | 1.4.58.1 | Mature |  |
| WebtoonXYZ | 1.4.62.1 | Mature |  |
| Weeb Central | 1.4.26.1 | Mature |  |
| WitchScans | 1.4.41.1 | Everyone |  |
| Writer Scans | 1.4.24.1 | Everyone |  |
| WuxiaWorld | 1.4.59.1 | Everyone |  |
| XlecX | 1.4.3.1 | Mature |  |
| XoManga | 1.4.4.1 | Mature |  |
| XOXO Comics | 1.4.16.1 | Everyone | Images unavailable to headless clients — every chapter page image is self-hosted on xoxocomic.com (`/comic/<slug>/<issue>/<id>/<n>.jpg`) but those URLs return HTTP 200 with a ~106 KB HTML "404!" reader page instead of image bytes for any non-browser request (verified across iOS/Googlebot UAs, image-only Accept, with/without referer/cookies). The site gates page images behind JS/Cloudflare/adblock detection, so Paperback can never retrieve them. Affects all headless clients. |
| XYZ Comics | 1.4.7.3 | Mature |  |
| YakshaComics | 1.4.61.1 | Everyone |  |
| YaoiHot | 1.4.3.1 | Mature |  |
| Yaoihub | 1.4.61.1 | Mature |  |
| YaoiScan | 1.4.58.1 | Mature |  |
| Zazamanga | 1.4.62.1 | Mature |  |
| Zinmanga | 1.4.61.1 | Mature |  |
| Zinmanga.net | 1.4.61.1 | Everyone |  |

## Project Layout

```
src/
  <SourceName>/
    main.ts        # source instance (usually a small config one-liner)
    pbconfig.ts    # extension manifest (name, version, content rating, ...)
    static/
      icon.png     # source icon (from the upstream keiyoushi source)
  utils/
    <framework>/   # one folder per shared theme framework
      template.ts       # the shared extension implementation
      settings.ts       # base-URL override state + settings form
      forms.ts          # advanced-search form (when the framework supports it)
    url-builder/
      base.ts           # URL builder helper
      array-query-variant.ts
```

The Paperback bundler only treats a `src/` subfolder as a source when it
contains **both** `main.ts` and `pbconfig.ts`. Everything under `src/utils/` is
shared code and is ignored by the bundler, so a framework can be imported via a
relative path (e.g. `../utils/madara/template`).

### How a source is wired

Each source's `main.ts` is just a small config that instantiates its
framework's extension class:

```ts
import { ContentRating } from "@paperback/types";
import { MadaraExtension } from "../utils/madara/template";

export const ManhuaFast = new MadaraExtension({
  name: "ManhuaFast",
  baseUrl: "https://manhuafast.com",
  mangaSubString: "manga",
  useNewChapterEndpoint: false,
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
});
```

> **Important:** the exported `const` name **must exactly match the folder
> name** (which is the source id). The Paperback loader imports each source via
> a named import — `import { ManhuaFast } from "../ManhuaFast/main.js"` — so a
> mismatch makes the source fail to install.

Per-source options (e.g. `mangaSubString`, `useNewChapterEndpoint`, `apiUrl`,
`pageListSelector`, mirror lists) are ported from each upstream Kotlin source.
The shared template implements popular/latest discovery, search (with sorting +
advanced filters where supported), manga details, chapters, page lists,
lazy-image attribute fallbacks, status normalization, a per-source settings
form, and the Cloudflare challenge interceptor.

### Standalone sources

Many sources aren't built on a shared framework — they have a fully
self-contained `main.ts` that implements the Paperback interfaces directly.
These include the long-standing standalones (**Mangago**,
**WeebCentral**, **MangaPill**, **MangaFreak**, **MangaKatana**, **Manga Demon**,
**TCB Scans**, **Flame Comics**, **AllManga**, **MangaGeko**,
**Batcave**, **MangaHere**, **AsuraScans**, **ComicK Fanmade**, **VyvyManga**,
**Temple Scan**, **ReadAllComics**, **MangaBolt**, **Manhwa18**, **Oppai Stream**,
**Comivex**, **MangaCloud**, **Paradise Scans**, **ManhwaZ**,
**Manga Drama**, **HentaiSco**, **Renascans**, **Sacachispa**, **NexComic**,
**Nuvia Toon**, **Milftoon**, **Mahouirexnohentaikarte**,
**Honkai Impact 3rd**, **Clone Manga**, **The Duck Webcomics**, **Oglaf**), the
many **self-contained webcomics** (e.g. Gunnerkrigg Court, Questionable Content,
Schlock Mercenary, El Goonish Shive, Megatokyo, Kill Six Billion Demons,
Darths & Droids, Hiveworks Comics, Cyanide & Happiness, Vixen Logic,
Vision Haze), **HTML/JSON manga &
gallery sites** (e.g. MangaFox, Mangatown, Dynasty, InfinityScans, Vortex Scans,
NineHentai, MyHentaiGallery, Multporn, Doujins), the four single-consumer theme
ports (**Goda**, **The Blank**, **XOXO Comics**, **Rolia Scan**), and the
auth/DRM platforms listed under *Notes & Limitations*. See the **Available
Sources** table above for the full list.

## Building

Requirements: Node.js 20+.

```bash
npm install        # install dependencies
npm run tsc        # typecheck (tsc --noEmit)
npm run bundle     # produce ./bundles
npm run serve      # serve ./bundles locally for testing in the app
```

`npm run bundle` outputs one folder per source under `bundles/`, plus
`versioning.json` (the repository manifest) and `index.html`.

## Deployment

Pushing to the `0.9/stable` branch triggers the
`.github/workflows/bundle-deploy.yaml` GitHub Action, which bundles every source
and publishes `bundles/` to the `gh-pages` branch under `0.9/stable/`. GitHub
Pages then serves it at the install URL above.

## Versioning

Versions use a four-part scheme: **`1.4.<keiyoushi>.<internal>`**.

The first three components mirror the upstream keiyoushi version for each
source, so upstream changes stay detectable:

- **Theme (framework) sources:** `1.4.(baseVersionCode + overrideVersionCode)`,
  where each framework's `baseVersionCode` comes from
  `lib-multisrc/<framework>/build.gradle.kts` and the per-source
  `overrideVersionCode` comes from `src/en/<dir>/build.gradle`.
- **Standalone sources:** `1.4.(extVersionCode)`.

The fourth component is this repo's **internal revision**. Bump it (`.1` →
`.2` → …) whenever a template or a source's config changes **without** a
corresponding upstream change, so the app still surfaces the update to users.

To pick up upstream updates, re-pull the keiyoushi repo and recompute the
first three components for each source. Any source whose recomputed
keiyoushi number is higher than the one published here has changed upstream
and should be reviewed; reset its internal revision to `.1` when you do.

## Notes & Limitations

- Sources are generated from shared framework logic. Standard sites on a given
  framework behave the same way as that framework's reference source.
- The Madara framework now carries per-source override knobs (load-more browsing,
  custom chapter/list/detail/page selectors, `chapterUrlSuffix`,
  `filterNonMangaItems`, etc.) mirroring the upstream keiyoushi subclasses, and
  the ~30 Madara sites with genuinely custom Kotlin logic (e.g. Hiperdex,
  Manga18fx, HentaiRead, Manga District, Firescans' AES chapter
  protector, the year-inference date parsers) are reproduced as small
  `MadaraExtension` subclasses.
- The bespoke standalone (non-framework) keiyoushi **English** sources are now
  ported as well, so essentially the full English catalog (framework-based and
  standalone) is available. Multi-language (`src/all`) sources remain out of
  scope for now.
- **Next.js React-Server-Component (RSC) sites** are read by parsing the flight
  payload rather than the rendered DOM: the chunk/model reference resolver is
  reproduced in TypeScript and reused by **MangaK** (shared theme),
  **InfinityScans**, **J-Novel**, **Temple Scan** and **Valir Scans**. Details
  and page lists come straight out of the payload, and where a site only exposes
  pages through a Next.js *server action* (InfinityScans) the action id is posted
  directly. These ids and the sites' rotating slug hashes are cached in extension
  state and re-derived automatically when a request starts failing.
- The **MangaK** theme fetches its genre list from the site at runtime
  (`api.<host>/genres`) instead of hard-coding it. The list is cached in
  extension state, which is what lets the settings screen render the *Global
  Genre Blacklist* picker; open the browse filters once on a fresh install so the
  cache is populated.
- **DRM page-image decryption is implemented.** A source interceptor's
  `interceptResponse` transforms the raw image `ArrayBuffer`: pixel/cell/tile
  descrambles run in-process on Paperback's polyfilled canvas
  (shared helpers in `src/utils/descramble/canvas.ts`), byte
  ciphers run directly on the `Uint8Array`, and AES/RSA use `window.crypto.subtle`.
  These sources now decode their scrambled / encrypted pages for free or owned
  content: **Mangago** (grid descramble), **Omoi** (Azuki, XOR), **K Manga**
  (cell descramble), **VIZ** (EXIF grid unshuffle), **Comix** (tile descramble +
  byte-XOR), **Coolmic** (PBKDF2 + AES-CBC), **Philia Scans** (AES-CTR/ChaCha20 +
  tile unscramble), **emaqi** (RSA-OAEP + AES-GCM), **Doujin.io - J18**
  (AES-ECB watermark patch composited over the page). HentaiNexus and Sunshine
  Butterfly encrypt only metadata (already handled), not image bytes.
  `Application.executeInWebView` is still used where a source's own JavaScript
  must run (e.g. Mangago's per-image descrambling-key derivation), not for the
  pixel work.
  WebCrypto has no ECB mode, so Doujin.io's AES-ECB layer is emulated with
  zero-IV CBC plus manual un-chaining (verified off-device against Node's
  `aes-128-ecb`/`aes-256-ecb`).
- **Canvas-polyfill caveat for tile remaps.** Paperback's in-process canvas
  polyfill does **not** reliably honour the 9-argument
  `drawImage(src, sx,sy,sw,sh, dx,dy,dw,dh)` source-crop form (the source
  sub-rectangle is ignored), and `getImageData`/`putImageData` apply an
  unreliable Y-axis origin that silently re-scrambles output. Tile cropping must
  therefore use only the 4-argument `drawImage(img, x, y, w, h)` form: draw the
  full image into a tile-sized scratch canvas shifted by `(-srcX0, -srcY0)` so
  only the wanted tile lands in bounds, then draw that scratch 1:1 to the
  destination position. **Comix** uses this technique; the Comix descramble math
  was validated off-device against a real scrambled page (seam-continuity
  reconstruction reproduced the page perfectly), proving the bug was the canvas
  primitive, not the permutation.
- **What still can't be bypassed is payment/login, not decryption.** Chapters a
  site refuses to serve to an anonymous/un-purchased account (most paid content on
  **K Manga**, **VIZ**, **Kodansha**, **Mangamo**, **WebNovel**, **J-Novel**,
  **BookWalker**, **Tapas**, **Coolmic**) return no bytes to decrypt, and
  **Madokami** needs HTTP Basic credentials. **The Blank**'s libsodium
  secretstream image layer (X25519 key-exchange + HMAC-signed URLs +
  XChaCha20-Poly1305 secretstream) is now fully reproduced in the runtime, so its
  images decrypt and render correctly. Browsing, search, details and chapter
  lists work for all of these.
- These extensions are **not affiliated** with the source websites. They only
  scrape publicly available pages.

## Upstream Sync Tracker

<!-- Machine-readable keiyoushi sync state. Format:
     LAST_REVIEWED_COMMIT=<full sha>
     LAST_REVIEWED_DATE=<ISO 8601>
     LAST_APPLIED_COMMIT=<full sha of newest commit that resulted in a code change>
     LAST_APPLIED_PR=<PR number>
     REVIEW_SCOPE=all English sources in our repo (~356 sources)
-->

```
LAST_REVIEWED_COMMIT=16cde44564d45c3fa9c14371b4d9152606a9821d
LAST_REVIEWED_DATE=2026-11-06
LAST_APPLIED_COMMIT=de743aed846da53e00c45ab26ee0e77f7bb4355b
LAST_APPLIED_PR=#20735
BASELINE_PORT_DATE=2026-06-20
```

**How to read:** All keiyoushi commits up to and including `LAST_REVIEWED_COMMIT`
have been evaluated against our sources. `LAST_APPLIED_COMMIT` is the newest
upstream commit that produced an actual code change here (Temple Scan, PR #20735).
This review covered the 413 upstream commits since `2b9ffe569`. Out of scope as
usual: non-English sources, `src/all` sources we do not ship, themes with no
consumer here, and CI/gradle chores. Every changed source was exercised end to
end against its live site (browse, details, chapters, pages, then the first image
request) unless it is Cloudflare gated from outside a device, which is listed
below. Ids already stored in users' libraries were kept wherever a source was
re-platformed, and the old shapes are mapped where the new API needs a different
key.

**Versions.** 354 sources were bumped. 202 moved to the new keiyoushi
`versionCode`; the other 152 belong to themes or sources whose upstream count
*reset* under the `libVersion` 1.6 scheme (#18703), so, as in the previous syncs,
they keep a monotonic keiyoushi component and only bump the internal revision.

**Twenty-seven sources removed** (383 -> 356). Upstream dropped them as dead
(#20008, #20237, #20235, #20313, #20436, #20630, #20673) and each was checked
independently rather than taken on its word: **Akai Comic**, **Anisa Scans**,
**DFlowScans**, **ReadComicOnline** (no DNS); **Fairy Scans**, **Greed Scans**,
**MangaDia**, **Manga Kiss**, **MangaReader.in**, **NixManga**, **Vanilla Scans**,
**Comic CX**, **CulturedWorks** (Cloudflare 52x origin errors or connection
refused); **Manhua Rush** (404); **ManhwaGet**, **ManhwaHub**, **Nyra Scans**,
**Rizz Comic (unoriginal)** (TLS handshake fails); **Yorai** (domain for sale);
**Spmanhwa** (empty shell); **Ninekon** (redirects to a different product);
**Manga Mirai** (the catalog routes now return the marketing home page);
**Razure** (novels only); **Alandal** (an IP studio page, not a reader);
**Galaxy Manga** (JS redirect shell); and **LikeManga** / **MangaYY**, which now
redirect to an unrelated site (mgread.io). The `paprika` framework had
MangaReader.in as its only consumer and is removed with it.

**Kept although upstream dropped them.** **AsiaToon** and **ReadAllComics** are
alive behind a solvable Cloudflare managed challenge (the same basis on which
ManhuaFast was kept), so they stay.

**Re-platformed or rewritten sources** (verified live; stored ids unchanged):

- **Temple Scan** (#20692, #20735, #20660). The site stopped sending page URLs in
  the chapter HTML and began renaming `title`, `series_slug`, `total_views` and
  the chapter fields to short keys that rotate on every rebuild. Upstream moved to
  a WebView that scrapes the rendered page. We instead keep reading the flight
  rows embedded in the ordinary HTML, identify every field by shape (slugs are
  lower-case kebab, the one remaining number on a catalog row is the view count,
  the label is the only non-URL string with a letter), and decode the reader's
  obfuscated page list: a base64url string per page, XOR'd with an xorshift32
  stream seeded from the page index and a key literal that only exists in the
  reader's JS chunk. The key is found by trying the chunk's literals until every
  page decodes to a URL, so a key rotation self-heals. Verified: 308-entry
  catalog, chapters, pages and a 2.8 MB image.
- **Renascans** (#20701): off Iken onto a bespoke `/api/v1` REST API. Old
  `slug#postId` series ids and `/series/<slug>/<chapter>#<id>` chapter ids are
  still accepted (chapters are re-mapped by number).
- **Sacachispa** (#20576): off HTML scraping onto a JSON API. The old slug and
  `series/<slug>/chapter/<n>` ids are mapped to the new UUIDs.
- **NexComic** (#20435): off MangaThemesia onto a catalog API plus `.rsc` pages.
- **Nuvia Toon**: domain `.com` -> `.org` and `/nuvia-api/series` -> `/api/comics`;
  gains a *Hide locked chapters* setting.
- **Milftoon** (#20136): rewritten for the Vue SPA. The site exposes each comic as
  a chain of issues linked by `next`; upstream lists only the first, we walk the
  chain (a 10-issue comic now shows all 10).
- **Mahouirexnohentaikarte** (#20358): now a single-title site.
- **Eva Scans** (#20045): directory moved to `/series`, the "premium" details
  layout is gone, and premium chapters have a *Hide premium chapters* setting.
- **MangaLix** (#20357): catalog moved to a `manga-data-*.js` preload and chapters
  to per-series JSON; the literal parser learned `void 0` and template strings.
  The whole-archive gzip inflater is deleted (the endpoint is a 404).
- **Asmodeus Scans** (#19995): moved to `KeyoappV2`; the legacy 11-hex slug repair
  is kept.

**Theme fixes:**

- **Iken**: the chapter filter required a `chapterStatus` field the
  `/api/chapters` endpoint never sends, which emptied every chapter list on all
  Iken sources. Locked-ness now decides, as upstream does.
- **Keyoapp**: chapter rows may be wrapped in a `div.chapter-card`; Art Lapsa's
  reader embeds its pages as `immersiveReader({ pages: JSON.parse('...') })`
  (a JS string literal that must be unescaped once before parsing), and its paid
  marker is a star-circle icon.
- **MangaK**: the site is on the Next.js Pages Router, so the data is a single
  `__NEXT_DATA__` blob; the flight-chunk reader (now joining slices as #20483
  does) stays as a fallback.
- **VineTheme / Valir Scans** (#20012): the reader payload is the `chapter` object
  that holds `pages`; matching any `chapter` key returned empty page lists.
- **EroMuse / 8Muses** (#20204): the section moved from `/comics/` to `/porn/`.
- **Madara / MangaDistrict**: kept from the previous window (date parsing, paging).
- **MangaThemesia**: chapter labels are whitespace-normalised.

**Not mirrored / still open:**

- **Comix** received many more upstream fixes (captcha solving, an API-based chapter
  list, `xrt`). It is Cloudflare gated from here, so it is version-aligned but not
  re-ported and needs an on-device pass.
- **HentaiRead**, **XOXO Comics**, **Toonily**, **Batcave**, **AllPornComic**,
  **Aqua Manga**, **ManhuaTop**, **Zazamanga**, **Mangakakalot**, **TopManhua.fan**,
  **Comic Asura**, **The Blank**, **LuaScans**, **MangaHub**, **ComicHubFree**,
  **Mangabat** and **Manganato** are Cloudflare gated from here; they are
  version-aligned only. **Aqua Manga** (#20463), **ManhuaTop** (#20453),
  **Zazamanga** (#20398), **Toonily** (#20604) and **TopManhua.fan** (#20598)
  received upstream changes that could not be reproduced.
- **VineTheme sites that sit behind Cloudflare managed rules** (Diva, Drake, Kayn,
  Witch, Elf Toon): `/api/series` answers 403 to non-browser clients, so the new
  list/page logic could not be exercised end to end; Valir Scans was.
- **Hiperdex**: its tRPC API now answers `401 Unauthorized: Invalid or missing API
  Key` to a bare client. Upstream sends no key either, so it likely depends on a
  session cookie we cannot obtain here; needs an on-device pass.
- **MangaCloud** (#20227) moved its handshake from a WebView to a Turnstile token
  call. The API answers 429 here, so the new handshake is untested.
- **Madara** `nonce` on view counts (#20668) only affects view tracking.

To check for new upstream changes, compare `LAST_REVIEWED_COMMIT` against
`https://github.com/keiyoushi/extensions-source/commits/main`.

## Credits

- [Paperback](https://github.com/Paperback-iOS/app) for the app and extension SDK.
- [keiyoushi/extensions-source](https://github.com/keiyoushi/extensions-source)
  for the original Tachiyomi sources and icons.
- The **keiyoushi extension developers and contributors**, whose original work
  every source in this repository is ported from. All credit for the source
  logic, scraping, and decryption belongs to them — this repository only adapts
  their extensions to the Paperback runtime. See the
  [keiyoushi contributors](https://github.com/keiyoushi/extensions-source/graphs/contributors)
  for the full list of authors.

