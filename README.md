# Paperback Extensions

A repository of community manga/manhua/comic extensions for
[Paperback](https://github.com/Paperback-iOS/app) **v0.9**.

Sources are converted from the
[keiyoushi Tachiyomi extensions](https://github.com/keiyoushi/extensions-source).
Each upstream theme framework (Madara, MangaThemesia, Keyoapp, Iken, MangaHub,
HeanCms, ZeistManga, MMRCMS, and many more) is reimplemented once as a shared
TypeScript template, and sources built on that framework reuse its implementation. A number of sources that don't share a framework (e.g. Mangago,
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
- **Per-source settings** — supported sources have a settings form with a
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

Shared site adapters live under `src/utils/`; other sources implement the
Paperback interfaces directly. Counts are based on the implementations in
this checkout.

| Framework | Style | Sources |
| --------- | ----- | ------: |
| Madara | HTML / AJAX | 88 |
| Public Data | JSON, HTML and RSC | 53 |
| Public HTML / Yii | HTML, including site-specific readers | 40 |
| MangaCatalog / SoloManga | HTML | 24 |
| MangaThemesia | HTML | 21 |
| Keyoapp / KeyoappV2 / Livewire | HTML / JSON | 16 |
| MangaHub | GraphQL | 11 |
| ZinManga.art | HTML / JSON | 8 |
| Iken | JSON | 5 |
| VineTheme | JSON / RSC | 5 |
| Guya | JSON | 3 |
| Toonz | HTML / RSC / JSON | 3 |
| MangaBox | HTML / JSON | 3 |
| MangaK | JSON / RSC | 3 |
| Bakkin | JSON | 2 |
| EroMuse | HTML | 2 |
| EZManhwa | JSON | 2 |
| FoolSlide | HTML | 2 |
| HeanCms | JSON | 2 |
| Manga18 | HTML | 2 |
| MangAdventure | JSON | 2 |
| Monochrome | JSON | 2 |
| Renascans | JSON | 2 |
| HotComics | HTML | 1 |
| Liliana | HTML | 1 |
| MangaReader | HTML | 1 |
| MMRCMS | HTML | 1 |
| ZeistManga | JSON / HTML | 1 |

## Available Sources

This checkout builds **464** sources (271 Mature, 193 Everyone).
Sources marked **Mature** may contain adult/NSFW content. Not all sources have
been tested on-device. See the [upstream sync tracker](#upstream-sync-tracker)
for the current coverage and pending ports.

| Source | Version | Content | Note |
| ------ | ------- | ------- | ---- |
| 18 Porn Comic | 1.4.3.3 | Mature |  |
| 1Manga.co | 1.4.41.1 | Mature |  |
| 4PornComic | 1.4.1.1 | Mature |  |
| 8Muses | 1.4.3.3 | Mature |  |
| 8Muses (unoriginal) | 1.4.1.1 | Mature |  |
| Aethon Webcomics | 1.4.1.1 | Everyone | Public episodes only; Premium episodes are omitted. |
| Akaza Scans | 1.4.32.3 | Everyone |  |
| AllManga | 1.4.31.1 | Mature |  |
| AllPornComic | 1.4.61.2 | Mature |  |
| AllPornComic.io | 1.4.58.2 | Mature |  |
| Alpha Manga | 1.4.3.1 | Everyone |  |
| AP Comics | 1.4.58.2 | Mature |  |
| Aqua Manga | 1.4.74.2 | Everyone |  |
| Arc-Relight | 1.4.16.3 | Everyone | Server down — arc-relight.com’s TLS certificate expired (Jun 22, 2026; Let’s Encrypt E7). iOS rejects the handshake (NSURLErrorDomain -1200 / errSSLClosedAbort -9802); curl/openssl confirm “certificate has expired”. Affects all clients, not just Paperback. Will re-test once the cert is renewed. |
| Arena Scans | 1.4.32.4 | Everyone |  |
| Arknights Comics | 1.4.2.1 | Everyone |  |
| Art Lapsa | 1.4.32.2 | Everyone |  |
| Arven Scans | 1.4.2.1 | Everyone |  |
| Asmodeus Scans | 1.4.28.2 | Mature |  |
| Assorted Scans | 1.4.18.3 | Everyone |  |
| Aster Scans | 1.4.2.1 | Everyone |  |
| Asura Scans | 1.4.71.1 | Everyone |  |
| Asuratoons (unoriginal) | 1.4.1.1 | Mature |  |
| Athrea Scans | 1.4.33.5 | Mature |  |
| Atsumaru | 1.4.26.1 | Mature |  |
| aurora | 1.4.5.1 | Everyone |  |
| Babes Rater | 1.4.1.1 | Mature |  |
| BabeSource | 1.4.0.1 | Mature |  |
| Baetoon | 1.4.0.1 | Everyone |  |
| Bakaloli | 1.4.1.1 | Mature |  |
| Bakkin | 1.4.7.3 | Everyone |  |
| Bakkin Self-hosted | 1.4.7.3 | Everyone |  |
| BatCave | 1.4.14.1 | Everyone |  |
| Battle In 5 Seconds After Meeting | 1.4.59.2 | Everyone |  |
| Bbato | 1.4.6.1 | Mature |  |
| BookWalker | 1.4.7.3 | Mature |  |
| Borat Scans | 1.4.58.2 | Everyone |  |
| BrainRotComics | 1.4.61.2 | Everyone |  |
| Broccoli Soup | 1.4.1.3 | Everyone |  |
| Bun Manga | 1.4.58.2 | Everyone |  |
| buttsmithy | 1.4.4.3 | Mature |  |
| CartoonPorn | 1.4.66.1 | Mature |  |
| Cathexis | 1.4.0.1 | Mature |  |
| Character Design References | 1.4.0.1 | Everyone |  |
| ClanManhwa | 1.4.0.1 | Mature |  |
| Clone Manga | 1.4.3.3 | Everyone |  |
| Clown Corps | 1.4.3.3 | Everyone |  |
| Cocomic | 1.4.60.3 | Mature |  |
| Collected Curios | 1.4.2.3 | Everyone |  |
| Colorized Mangas | 1.4.2.1 | Everyone |  |
| Comic Asura | 1.4.34.5 | Mature |  |
| ComicHubFree | 1.4.3.3 | Everyone |  |
| ComicLand | 1.4.1.3 | Mature |  |
| Comivex | 1.4.3.3 | Everyone |  |
| Comix | 1.4.62.2 | Mature | Scanlation group shown in each chapter title, e.g. [Group]. |
| Comizy | 1.4.14.1 | Mature |  |
| Complex Bowler | 1.4.1.1 | Everyone |  |
| Coolmic | 1.4.4.3 | Mature |  |
| Cucumber Manga | 1.4.58.2 | Mature |  |
| Cutie Comics | 1.4.5.3 | Mature |  |
| Cyanide & Happiness | 1.4.5.3 | Everyone |  |
| Danke fürs Lesen | 1.4.7.3 | Mature |  |
| Dark Legacy Comics | 1.4.1.3 | Everyone |  |
| Dark Science | 1.4.1.3 | Everyone |  |
| Darths & Droids | 1.4.2.3 | Everyone |  |
| Death Toll Scans | 1.4.7.1 | Everyone |  |
| Decadence Scans | 1.4.60.2 | Mature |  |
| DesireScans | 1.4.1.1 | Mature |  |
| Digital Comic Museum | 1.4.4.3 | Everyone |  |
| Diva Scans | 1.4.34.2 | Mature |  |
| Doujin.io - J18 | 1.4.5.1 | Mature |  |
| Doujins | 1.4.6.3 | Mature |  |
| DragonTea | 1.4.63.2 | Everyone |  |
| Drake Scans | 1.4.57.2 | Everyone |  |
| Dynasty | 1.4.31.2 | Mature |  |
| EAHentai | 1.4.1.1 | Mature |  |
| Eggporncomics | 1.4.3.3 | Mature |  |
| El Goonish Shive | 1.4.2.3 | Everyone |  |
| Elan School | 1.4.1.3 | Everyone |  |
| Elf Toon | 1.4.34.6 | Everyone |  |
| emaqi | 1.4.3.1 | Mature |  |
| Eris Scans | 1.4.24.2 | Mature |  |
| Ero18x | 1.4.58.2 | Mature |  |
| Erofus | 1.4.3.3 | Mature |  |
| Eva Scans | 1.4.35.4 | Everyone |  |
| Existential Comics | 1.4.5.3 | Everyone |  |
| Extra Fabulous Comics | 1.4.1.1 | Mature |  |
| EZmanga | 1.4.62.4 | Everyone |  |
| Fairies vs Tentacles | 1.4.0.1 | Mature |  |
| Flame Comics | 1.4.50.3 | Everyone |  |
| Frieren Online | 1.4.58.2 | Everyone |  |
| Fropi | 1.4.0.1 | Mature |  |
| GakaMangas | 1.4.58.2 | Everyone |  |
| GalaxyDegenScans | 1.4.62.2 | Mature |  |
| GEDE Comix | 1.4.58.2 | Mature |  |
| Gensura | 1.4.3.3 | Mature |  |
| Genz Toons | 1.4.57.2 | Everyone |  |
| GirlsTop | 1.4.1.3 | Mature |  |
| Goda | 1.4.4.1 | Everyone |  |
| Gone with the Blastwave | 1.4.4.1 | Everyone |  |
| Gourmet Scans | 1.4.58.2 | Mature |  |
| Grim Scans | 1.4.24.1 | Everyone |  |
| Grrl Power Comic | 1.4.5.3 | Everyone |  |
| Gunnerkrigg Court | 1.4.3.3 | Everyone |  |
| Guya | 1.4.25.3 | Everyone |  |
| Hachirumi | 1.4.7.3 | Mature |  |
| HariManga.co.uk | 1.4.0.1 | Mature |  |
| HariManga.us.com | 1.4.0.1 | Mature |  |
| HD Porn Comics | 1.4.1.1 | Mature |  |
| Hentai Desi | 1.4.2.1 | Mature |  |
| Hentai.yoga | 1.4.1.1 | Mature |  |
| Hentai1.io | 1.4.65.1 | Mature |  |
| Hentai18 | 1.4.1.1 | Mature |  |
| Hentai20 (Unoriginal) | 1.4.1.1 | Mature |  |
| Hentai4Free | 1.4.58.2 | Mature |  |
| HentaiDad | 1.4.1.1 | Mature |  |
| HentaiDeck | 1.4.2.1 | Mature |  |
| HentaiFC | 1.4.1.1 | Mature |  |
| HentaiForce | 1.4.0.1 | Mature |  |
| HentaiFull | 1.4.0.1 | Mature |  |
| HentaiHere | 1.4.7.4 | Mature |  |
| HentaiKisu | 1.4.1.3 | Mature |  |
| HentaiKun | 1.4.2.1 | Mature |  |
| HentaiNexus | 1.4.21.2 | Mature |  |
| HentaiPill | 1.4.1.1 | Mature |  |
| HentaiRead | 1.4.62.4 | Mature |  |
| HentaiRead.io | 1.4.2.1 | Mature |  |
| HentaiTnT | 1.4.7.2 | Mature |  |
| HentaiXComic | 1.4.58.2 | Mature |  |
| HentaiXDickgirl | 1.4.58.2 | Mature |  |
| HentaiXYuri | 1.4.58.2 | Mature |  |
| Hentara | 1.4.3.3 | Mature |  |
| Hijala Scans | 1.4.29.1 | Everyone |  |
| Hiperdex | 1.4.91.2 | Mature |  |
| Hive Scans | 1.4.73.1 | Everyone |  |
| Hiveworks Comics | 1.4.12.3 | Everyone |  |
| HM2D | 1.4.60.2 | Mature |  |
| Honkai Impact 3rd | 1.4.4.2 | Everyone |  |
| HotComics | 1.4.3.4 | Mature | The upstream package moved to a multilingual module; this port still serves the English catalog. |
| Hunlight Comics | 1.4.65.1 | Mature |  |
| Hyakuro Translations | 1.4.2.1 | Mature |  |
| HYPERCOMIC | 1.4.1.1 | Everyone |  |
| I Roved Out | 1.4.5.3 | Mature |  |
| I'm An Evil God | 1.4.7.5 | Everyone |  |
| ILikeComix | 1.4.2.1 | Mature |  |
| Infinite-Scan | 1.4.1.1 | Everyone |  |
| InfinityScans | 1.4.16.1 | Mature |  |
| Inkora | 1.4.1.1 | Mature |  |
| J-Novel | 1.4.4.3 | Everyone |  |
| K Manga | 1.4.8.1 | Everyone | Only unlocked/free chapters tested; rented/purchased chapters require logging in (region-locked to Japan). |
| Kaiji Manga Online | 1.4.3.1 | Everyone |  |
| Kaizen Scan | 1.4.24.2 | Mature | Coin-locked (paid) chapters can’t be opened — purchase required on the site. |
| KaliScan.org (unoriginal) | 1.4.65.1 | Mature |  |
| KaliScans.org (unoriginal) | 1.4.1.1 | Mature |  |
| Kappa Beast | 1.4.33.3 | Mature |  |
| Kayn Scans | 1.4.40.2 | Everyone |  |
| keenspot | 1.4.3.3 | Everyone |  |
| Kemono Café | 1.4.0.1 | Mature |  |
| Ken Scans | 1.4.40.1 | Everyone |  |
| Kensscan | 1.4.66.1 | Mature | Public chapters only; distinct from Ken Scans. |
| KeroScans | 1.4.10.1 | Mature |  |
| Kewn Scans | 1.4.25.1 | Everyone |  |
| Kill Six Billion Demons | 1.4.6.3 | Everyone |  |
| King of Shojo | 1.4.32.4 | Mature |  |
| KingComiX | 1.4.3.1 | Mature |  |
| Kissmanga.in | 1.4.62.2 | Mature |  |
| Kitsune Dawn | 1.4.33.1 | Mature | Public chapters only; paid chapters are omitted. |
| Kodansha | 1.4.2.1 | Mature |  |
| KokoMangas | 1.4.60.2 | Mature |  |
| Komix | 1.4.3.1 | Mature | Distinct from Comix. |
| Kotokotek | 1.4.1.1 | Mature | Public comics only; paid Uncensored editions are excluded. |
| KSGroupScans | 1.4.58.2 | Mature |  |
| Kun Manga Online | 1.4.64.1 | Mature |  |
| KunManga.co.uk | 1.4.0.1 | Mature |  |
| KuraManga | 1.4.4.1 | Mature |  |
| Lagoon Scans | 1.4.32.5 | Everyone |  |
| Leslie&Victims | 1.4.2.3 | Everyone |  |
| LewdManhwa | 1.4.8.1 | Mature |  |
| Lgbtics | 1.4.67.1 | Mature |  |
| LGBToon | 1.4.2.1 | Mature |  |
| LHTranslation | 1.4.59.2 | Everyone |  |
| Lily Manga | 1.4.65.2 | Mature |  |
| LinkManga | 1.4.58.2 | Mature |  |
| Loading Artist | 1.4.3.3 | Everyone |  |
| LoLoBun | 1.4.2.1 | Everyone |  |
| Lovesjane Scans | 1.4.66.1 | Everyone |  |
| Lua Scans | 1.4.54.1 | Everyone |  |
| Luminare Translations | 1.4.3.4 | Everyone |  |
| Luna Toons | 1.4.25.2 | Mature |  |
| LustToon | 1.4.4.1 | Mature |  |
| LuxManga | 1.4.4.1 | Everyone |  |
| Madara Scans | 1.4.35.4 | Everyone |  |
| MadaraDex | 1.4.63.1 | Mature |  |
| Madokami | 1.4.19.1 | Everyone | Needs HTTP Basic account credentials. |
| Magus Manga | 1.4.76.1 | Everyone |  |
| Mahouirexnohentaikarte | 1.4.57.1 | Mature |  |
| Manga 18x | 1.4.59.2 | Mature |  |
| Manga Dass | 1.4.60.2 | Mature |  |
| Manga Demon | 1.4.20.3 | Everyone |  |
| Manga District | 1.4.76.2 | Mature |  |
| Manga Drama | 1.4.52.3 | Mature |  |
| Manga Eclipse | 1.4.65.1 | Everyone |  |
| Manga Trend | 1.4.32.4 | Everyone |  |
| Manga-Bay | 1.4.5.1 | Mature |  |
| Manga.uno | 1.4.3.1 | Mature |  |
| Manga18.Club | 1.4.3.3 | Mature |  |
| Manga18Free | 1.4.59.2 | Mature |  |
| Manga18fx | 1.4.61.2 | Mature |  |
| Mangabat | 1.4.26.1 | Mature |  |
| MangaBolt | 1.4.1.5 | Everyone | Redesigned site. If a saved title does not resolve, search for it again; refresh old chapter lists. |
| MangaCherri | 1.4.1.1 | Everyone |  |
| Mangack | 1.4.2.3 | Everyone |  |
| MangaCloud | 1.4.8.3 | Everyone |  |
| MangaDE | 1.4.2.1 | Mature |  |
| MangaDot | 1.4.29.2 | Mature |  |
| Mangaforfree.com | 1.4.68.1 | Mature |  |
| MangaFox | 1.4.9.4 | Mature |  |
| MangaFox.fun | 1.4.41.1 | Mature |  |
| Mangafreak | 1.4.15.3 | Mature |  |
| Mangafree | 1.4.58.2 | Mature |  |
| MangaGeko | 1.4.34.3 | Mature |  |
| MangaGG | 1.4.62.2 | Mature |  |
| Mangago | 1.4.45.1 | Mature |  |
| Mangahere | 1.4.24.5 | Mature | Page images load slowly — each page URL must be fetched and de-obfuscated via a separate sequential request. |
| MangaHere.onl | 1.4.41.1 | Mature |  |
| MangaHome | 1.4.1.1 | Mature |  |
| MangaHot | 1.4.66.1 | Mature |  |
| MangaHub | 1.4.51.1 | Mature |  |
| MangaK | 1.4.37.2 | Mature |  |
| Mangakakalot | 1.4.28.2 | Mature |  |
| Mangakakalot.fun | 1.4.41.1 | Mature |  |
| MangaKatana | 1.4.12.4 | Mature |  |
| MangaLix | 1.4.3.1 | Mature |  |
| MangaManiacs | 1.4.58.2 | Mature |  |
| MangaMelon | 1.4.3.1 | Mature |  |
| Mangamo | 1.4.9.1 | Everyone |  |
| Manganato | 1.4.25.2 | Mature |  |
| MangaNel | 1.4.41.1 | Mature |  |
| MangaNow | 1.4.6.1 | Mature |  |
| MangaOnline.fun | 1.4.41.1 | Mature |  |
| MangaOwl.io (unoriginal) | 1.4.59.2 | Mature |  |
| MangaPanda.onl | 1.4.41.1 | Everyone |  |
| MangaPark.tv (unoriginal) | 1.4.65.1 | Mature |  |
| MangaPill | 1.4.9.3 | Mature |  |
| MangaRead.org | 1.4.61.2 | Mature |  |
| MangaReader.site | 1.4.41.1 | Everyone |  |
| Mangastash | 1.4.1.1 | Mature |  |
| Mangasushi | 1.4.61.2 | Everyone |  |
| MangaTaro | 1.4.0.1 | Mature |  |
| Mangatellers | 1.4.7.1 | Everyone |  |
| MangaToday | 1.4.41.1 | Mature |  |
| Mangatown | 1.4.10.4 | Mature |  |
| MangaYi | 1.4.3.1 | Everyone |  |
| Manhua Plus | 1.4.66.2 | Everyone |  |
| ManhuaHot | 1.4.58.2 | Everyone |  |
| Manhuanext | 1.4.59.2 | Everyone |  |
| ManhuaPlus (unoriginal) | 1.4.5.3 | Everyone |  |
| ManhuaPlus.top | 1.4.1.1 | Everyone |  |
| ManhuaTop | 1.4.58.2 | Mature |  |
| ManhuaUS | 1.4.63.2 | Everyone |  |
| Manhwa Comics | 1.4.58.2 | Mature |  |
| Manhwa Reads | 1.4.58.2 | Mature |  |
| Manhwa Toon | 1.4.60.2 | Mature |  |
| Manhwa18 | 1.4.14.3 | Mature |  |
| Manhwa18.today | 1.4.65.1 | Mature |  |
| Manhwa18Dash | 1.4.1.1 | Mature |  |
| Manhwa18TX | 1.4.1.1 | Mature |  |
| Manhwa210 | 1.4.1.1 | Mature |  |
| Manhwa68 | 1.4.61.2 | Mature |  |
| ManhwaBuddy | 1.4.3.3 | Mature |  |
| Manhwaddict | 1.4.1.1 | Mature |  |
| ManhwaDen | 1.4.58.2 | Mature |  |
| ManhwaFan | 1.4.0.1 | Mature |  |
| ManhwaGalaxy | 1.4.1.1 | Mature |  |
| ManhwaH | 1.4.1.1 | Mature |  |
| ManhwaHub.to | 1.4.65.1 | Mature |  |
| Manhwalike | 1.4.3.4 | Mature |  |
| ManhwaOnline | 1.4.1.1 | Mature |  |
| ManhwaRead | 1.4.2.1 | Mature |  |
| Manhwatop | 1.4.60.2 | Mature |  |
| ManhwaUS | 1.4.3.1 | Mature |  |
| ManhwaX (unoriginal) | 1.4.1.1 | Mature |  |
| ManhwaZ | 1.4.44.1 | Mature |  |
| ManhwaZone | 1.4.1.3 | Mature |  |
| Megatokyo | 1.4.4.3 | Everyone |  |
| Mehgazone | 1.4.2.3 | Mature |  |
| MeiToon | 1.4.24.1 | Everyone |  |
| Mgread.io | 1.4.7.2 | Mature |  |
| Milftoon | 1.4.59.1 | Mature |  |
| Mist Scans | 1.4.25.2 | Mature |  |
| MLBB Lore | 1.4.1.3 | Everyone |  |
| Monochrome Custom | 1.4.6.3 | Everyone |  |
| Monochrome Scans | 1.4.5.3 | Everyone |  |
| Multporn | 1.4.6.3 | Mature |  |
| MurimScan | 1.4.51.1 | Mature | Paid (VIP) chapters can’t be opened — they require purchase/login on the site. |
| MyAdultComics | 1.4.1.3 | Mature |  |
| MyHentaiComics | 1.4.4.3 | Mature |  |
| MyHentaiGallery | 1.4.10.3 | Mature |  |
| MyMangaList | 1.4.1.1 | Mature |  |
| MyReadingComic | 1.4.1.1 | Mature |  |
| Myth Toons | 1.4.1.1 | Mature |  |
| NexComic | 1.4.32.4 | Mature |  |
| NineHentai | 1.4.6.3 | Mature |  |
| Ninko Comics | 1.4.3.1 | Everyone |  |
| Nortverse | 1.4.1.1 | Mature |  |
| NovelCrow | 1.4.67.1 | Mature |  |
| NovelDex | 1.4.12.1 | Mature |  |
| Nuvia Toon | 1.4.4.1 | Everyone |  |
| Nux Scans | 1.4.2.3 | Everyone |  |
| Nyanu Kafe | 1.4.25.1 | Everyone |  |
| Nyx Scans | 1.4.35.1 | Everyone |  |
| O Translations | 1.4.0.1 | Everyone |  |
| OctopusManga | 1.4.58.2 | Mature |  |
| Oglaf | 1.4.4.3 | Mature |  |
| Oh Joy Sex Toy | 1.4.3.3 | Mature |  |
| Omega Scans | 1.4.53.1 | Mature |  |
| Omoi | 1.4.2.4 | Mature |  |
| One Punch Man Online | 1.4.2.4 | Everyone |  |
| OneManga.info | 1.4.42.1 | Mature |  |
| Only The Best Hentai | 1.4.1.3 | Mature |  |
| oots | 1.4.3.3 | Everyone |  |
| Oppai Stream | 1.4.5.3 | Mature |  |
| Orchisasia | 1.4.58.2 | Mature |  |
| Orion Scans | 1.4.29.1 | Everyone |  |
| OriYami | 1.4.2.1 | Everyone |  |
| Paradise Scans | 1.4.24.1 | Mature |  |
| Paritehaber | 1.4.59.2 | Mature |  |
| Patch Friday | 1.4.2.3 | Everyone |  |
| Petrotechsociety | 1.4.58.2 | Mature |  |
| Philia Scans | 1.4.59.3 | Everyone |  |
| PornComix | 1.4.49.3 | Mature |  |
| Pornhwa.me | 1.4.2.1 | Mature |  |
| Pornhwa18 | 1.4.1.1 | Mature |  |
| PornhwaDB Reader | 1.4.2.1 | Mature |  |
| Pornhwaz | 1.4.65.1 | Mature |  |
| Qi Scans | 1.4.26.4 | Everyone |  |
| Questionable Content | 1.4.10.4 | Everyone |  |
| Rackus | 1.4.39.4 | Everyone |  |
| Rage Scans | 1.4.34.3 | Everyone |  |
| Randowiz | 1.4.2.3 | Everyone |  |
| Raven Scans | 1.4.37.3 | Mature |  |
| Read Attack on Titan Shingeki no Kyojin Manga | 1.4.14.4 | Everyone |  |
| Read Berserk Manga | 1.4.9.4 | Everyone |  |
| Read Black Clover Manga Online | 1.4.8.6 | Everyone |  |
| Read Bleach Manga Online | 1.4.2.1 | Everyone |  |
| Read Blue Lock Manga Online | 1.4.2.1 | Everyone |  |
| Read Chainsaw Man Manga Online | 1.4.10.4 | Mature |  |
| Read Comics Online | 1.4.15.3 | Everyone |  |
| Read Fairy Tail & Edens Zero Manga Online | 1.4.10.4 | Everyone |  |
| Read Horimiya Online | 1.4.3.1 | Everyone |  |
| Read Ichi the Witch Manga Online | 1.4.2.1 | Everyone |  |
| Read Jujutsu Kaisen Manga Online | 1.4.10.4 | Everyone |  |
| Read Kagurabachi Manga Online | 1.4.2.1 | Everyone |  |
| Read Kingdom Manga Online | 1.4.9.4 | Everyone |  |
| Read Maid Sama Manga Online | 1.4.3.1 | Everyone |  |
| Read Nanatsu no Taizai 7 Deadly Sins Manga Online | 1.4.11.4 | Everyone |  |
| Read One Piece Manga Online | 1.4.9.4 | Everyone |  |
| Read One-Punch Man Manga Online | 1.4.9.4 | Everyone |  |
| Read Sakamoto Days Manga Online | 1.4.2.1 | Everyone |  |
| Read Solo Leveling Manga Manhwa Online | 1.4.11.4 | Everyone |  |
| Read The Beginning After The End Manga Online | 1.4.3.1 | Everyone |  |
| Read The Exiled Heavy Knight Manga Online | 1.4.4.1 | Everyone |  |
| Read Tokyo Ghoul Re & Tokyo Ghoul Manga Online | 1.4.12.4 | Everyone |  |
| Read Vagabond Manga | 1.4.1.3 | Everyone |  |
| ReadComicsOnline.lol | 1.4.1.1 | Everyone |  |
| ReadManga18 | 1.4.3.1 | Mature |  |
| Real Life Comics | 1.4.3.3 | Everyone |  |
| ReiManga | 1.4.9.1 | Mature |  |
| Reinbach Art | 1.4.3.1 | Mature |  |
| Renascans | 1.4.30.2 | Everyone |  |
| Revival Scans | 1.4.2.1 | Mature |  |
| Rinko Comics | 1.4.3.1 | Everyone |  |
| RitharScans | 1.4.30.1 | Everyone |  |
| Rizz Comic | 1.4.46.3 | Everyone |  |
| RokariComics | 1.4.34.4 | Everyone |  |
| Rolia Scan | 1.4.9.3 | Everyone |  |
| Rose Squad Scans | 1.4.59.2 | Mature |  |
| Ruby Comics | 1.4.66.1 | Mature |  |
| Rule34Comic | 1.4.2.1 | Mature |  |
| RuriDragon Manga Online | 1.4.3.1 | Everyone |  |
| S2Manga | 1.4.63.2 | Mature |  |
| Sabrina Online | 1.4.2.3 | Everyone |  |
| SACACHISPA | 1.4.3.1 | Mature |  |
| Sana Scans | 1.4.29.1 | Everyone |  |
| Saturday Morning Breakfast Comics | 1.4.2.3 | Everyone |  |
| Schale Scans | 1.4.1.1 | Mature |  |
| Schlock Mercenary | 1.4.2.3 | Everyone |  |
| Scythe Scans | 1.4.40.4 | Everyone |  |
| Setsu Scans | 1.4.62.2 | Everyone |  |
| SilentQuill | 1.4.35.2 | Mature |  |
| Siren Scans | 1.4.35.1 | Everyone |  |
| Sleepy Translations | 1.4.59.2 | Everyone |  |
| Snafu Comics | 1.4.2.1 | Everyone |  |
| Solar and Sundry | 1.4.2.3 | Everyone |  |
| SpyFakku | 1.4.16.3 | Mature |  |
| StoneScape | 1.4.50.3 | Everyone |  |
| Sunshine Butterfly Scans | 1.4.39.4 | Mature |  |
| SUPER MEGA | 1.4.4.3 | Everyone |  |
| Swords Comic | 1.4.5.3 | Everyone |  |
| Tailspace | 1.4.1.1 | Mature |  |
| Tapas | 1.4.24.5 | Mature | Locked/paywalled chapters can’t be opened — purchase required. |
| TCB Scans | 1.4.12.3 | Everyone |  |
| Team Shadowi | 1.4.4.2 | Mature |  |
| Temple Scan | 1.4.67.2 | Mature | Domain updated to templecomic.com; Turnstile/anti-bot checks are not bypassed. |
| The Blank | 1.4.57.4 | Mature | Kept on legacy adapter; upstream Partner API requires an issued key and account login. |
| The Draw Play | 1.4.0.1 | Everyone |  |
| The Duck Webcomics | 1.4.5.1 | Mature |  |
| The Far Side | 1.4.1.1 | Everyone |  |
| The Girl from Random Chatting Manga Online | 1.4.3.1 | Everyone |  |
| The Property of Hate | 1.4.7.1 | Everyone |  |
| The Wandering Inn | 1.4.0.1 | Everyone |  |
| Thunderscans | 1.4.33.3 | Everyone |  |
| Tidal Scans | 1.4.1.1 | Mature |  |
| TimelessToons | 1.4.25.2 | Mature |  |
| Tinyview | 1.4.1.1 | Mature |  |
| Toon Hub | 1.4.1.1 | Mature |  |
| ToonGod | 1.4.63.2 | Mature |  |
| ToonGod (Unoriginal) | 1.4.1.1 | Mature |  |
| ToonGrab | 1.4.2.1 | Everyone |  |
| ToonHey | 1.4.2.3 | Mature |  |
| Toonily | 1.4.77.2 | Mature |  |
| Toonizy | 1.4.59.2 | Mature |  |
| ToonTop | 1.4.7.2 | Mature | Formerly Toonily.me; the Paperback ID is unchanged. |
| Toonx | 1.4.8.1 | Mature |  |
| Toonz | 1.4.8.1 | Mature |  |
| Top Manhua | 1.4.65.2 | Mature |  |
| TopManga | 1.4.1.1 | Mature |  |
| TopManhua.fan | 1.4.59.2 | Mature |  |
| Tower Of God Manga Online | 1.4.3.1 | Everyone |  |
| Transfusions | 1.4.1.1 | Mature |  |
| TritiniaScans | 1.4.62.2 | Everyone |  |
| Valir Scans | 1.4.31.2 | Everyone |  |
| vgperson | 1.4.9.1 | Everyone |  |
| Violet Scans | 1.4.37.4 | Everyone |  |
| Vision Haze | 1.4.2.1 | Everyone |  |
| Vixen Logic | 1.4.2.1 | Everyone |  |
| VIZ | 1.4.31.1 | Everyone | Free chapters only; full library is region-gated (US). |
| Vortex Scans | 1.4.93.1 | Everyone |  |
| Voyce.Me | 1.4.9.1 | Everyone |  |
| VyvyManga | 1.4.46.2 | Mature |  |
| War For Rayuba | 1.4.5.1 | Everyone |  |
| Webcomics | 1.4.12.1 | Everyone |  |
| Webdex Scans | 1.4.57.1 | Everyone |  |
| WebNovel | 1.4.15.1 | Everyone |  |
| Webtoon Hentai (unoriginal) | 1.4.1.1 | Mature |  |
| WebtoonClub | 1.4.3.1 | Mature |  |
| WebtoonScan | 1.4.58.2 | Mature |  |
| WebtoonXYZ | 1.4.62.2 | Mature |  |
| Weeb Central | 1.4.26.2 | Mature |  |
| Wildtoon | 1.4.2.1 | Mature |  |
| Writer Scans | 1.4.24.1 | Everyone |  |
| XlecX | 1.4.3.1 | Mature |  |
| XoManga | 1.4.4.1 | Mature |  |
| XOXO Comics | 1.4.16.1 | Everyone | Images unavailable to headless clients — every chapter page image is self-hosted on xoxocomic.com (`/comic/<slug>/<issue>/<id>/<n>.jpg`) but those URLs return HTTP 200 with a ~106 KB HTML "404!" reader page instead of image bytes for any non-browser request (verified across iOS/Googlebot UAs, image-only Accept, with/without referer/cookies). The site gates page images behind JS/Cloudflare/adblock detection, so Paperback can never retrieve them. Affects all headless clients. |
| XYZ Comics | 1.4.7.4 | Everyone |  |
| YakshaComics | 1.4.61.2 | Everyone |  |
| Yaoihub | 1.4.61.2 | Mature |  |
| YaoiScan | 1.4.58.2 | Mature |  |
| YaoiScan (Unoriginal) | 1.4.1.1 | Mature |  |
| Yiff Comics (unoriginal) | 1.4.1.1 | Mature |  |
| Zazamanga | 1.4.62.2 | Mature |  |
| ZinManga.art | 1.4.0.1 | Mature |  |
| Zinmanga.net | 1.4.64.1 | Mature |  |
| ZipComic | 1.4.1.1 | Everyone |  |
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

export const APComics = new MadaraExtension({
  name: "AP Comics",
  baseUrl: "https://apcomics.org",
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

## Building

Requirements: Node.js 20+.

```bash
npm install        # install dependencies
npm run tsc -- --noEmit  # type-check without writing JS into src/
npm run bundle           # regenerate ./bundles
npm run test:catalog     # offline checks against the generated bundles
npm run serve            # serve ./bundles locally for testing in the app
```

`npm run bundle` outputs one folder per source under `bundles/`, plus
`versioning.json` (the repository manifest) and `index.html`.

## Deployment

Pushing to the `0.9/stable` branch triggers the
`.github/workflows/bundle-deploy.yaml` GitHub Action, which bundles every source
and publishes `bundles/` to the `gh-pages` branch under `0.9/stable/`. GitHub
Pages then serves it at the install URL above.

## Versioning

Versions use **`1.4.<keiyoushi>.<internal>`**. New sources use the upstream
package version code as their third component. In current upstream Gradle
files this is `versionCode`, plus the theme's `baseVersionCode` for a theme
source. The format in older upstream revisions used `extVersionCode` or
`overrideVersionCode` instead.

When a port catches up to a higher upstream version code, use that code and
reset the internal revision to `.1`. Keep versions monotonic: if the upstream
code reset, only part of the change was ported, or the change is local (such
as an icon refresh or shared parser fix), keep the third component and bump
the internal revision. An Android-side change alone does not require a
Paperback release.

## Notes & Limitations

- Keiyoushi extensions target a different app and are not installable directly
  in Paperback. A source must have its own compatible implementation before
  it is listed here.
- This repository primarily ports English sources. Existing English adapters
  for a few multilingual packages remain; other languages are out of scope.
- A site can change domain or markup without notice. Compilation and fixture
  tests verify the repository and selected parsers, not live site access or
  Paperback on iOS. Locked chapters still require access from the source site.
- These extensions are not affiliated with the source websites.

## Upstream Sync Tracker

```
LAST_CATALOG_COMMIT=3b0a5e269ddf1284eaf99422f3100951f0aeb9fa
LAST_CATALOG_DATE=2026-12-22
LAST_REVIEWED_COMMIT=16cde44564d45c3fa9c14371b4d9152606a9821d
LAST_REVIEWED_DATE=2026-11-06
LAST_APPLIED_COMMIT=3b0a5e269ddf1284eaf99422f3100951f0aeb9fa
LAST_APPLIED_PR=#22216
BASELINE_PORT_DATE=2026-06-20
```

`LAST_CATALOG_COMMIT` is the December 21 upstream snapshot used to reconcile
package names and removals. `LAST_REVIEWED_COMMIT` is the previous full-review
checkpoint; don't use the catalog snapshot as a claim that every upstream
implementation change has been ported. `LAST_APPLIED_COMMIT` records the
newest upstream change applied here (an icon update).

The December 21 sync removed **22** retired ports, added **112** adapters
(59 in the follow-up pass), and bumped **129** existing ports for adapter,
theme, or icon updates. The December 22 follow-up synced through
`3b0a5e26` (#22216), adding **18** sources (from **16** pending upstream
packages) and updating **18** existing sources (13 shared Iken/MangaHub
updates + 5 standalone adapter updates). **22** upstream English packages
remain unshipped (18 out-of-scope/blocked, 4 deferred for runtime or policy
review). See the [December 22 sync report](docs/upstream-sync-2026-12-22.md)
and the [December 21 sync report](docs/upstream-sync-2026-12-21.md) for details.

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
