# Keiyoushi catalog sync — December 21, 2026

Compared [the November 6 baseline](https://github.com/keiyoushi/extensions-source/tree/16cde44564d45c3fa9c14371b4d9152606a9821d)
with [the December 21 snapshot](https://github.com/keiyoushi/extensions-source/tree/57de8bdc4ee2cd81717751d6c7cc4b9fa19045e0).
Upstream `src/en` grew from 425 to 480 packages. This checkout
builds 446 sources: 442 English packages plus
4 previously shipped English adapters for packages in
`src/all`. This is a catalog reconciliation and a partial runtime port, not full
keiyoushi feature parity.

## Removals

The following Paperback IDs no longer have a matching upstream package:

- AsiaToon (`AsiaToon`)
- ComicK Fanmade (`ComicKFan`)
- FlameScans.lol (`FlameScansLol`)
- GingeRTooN (`GingeRTooN`)
- Hades Scans (`HadesScans`)
- Hentai3z.CC (`Hentai3zCC`)
- HentaiSco (`HentaiSco`)
- Jinmangas (`Jinmangas`)
- MangaHe (`MangaHe`)
- Manhua Zonghe (`ManhuaZonghe`)
- ManhuaFast.net (unoriginal) (`ManhuaFastNetUnoriginal`)
- ManhwaManhua (`ManhwaManhua`)
- ManhwaNex (`ManhwaNex`)
- New Manhwa (`NewManhwa`)
- ReadAllComics (`ReadAllComics`)
- ScansGG (`ScansGG`)
- TodayManga (`TodayManga`)
- TopManhua.net (`TopManhuaNet`)
- WitchScans (`WitchScans`)
- WuxiaWorld (`WuxiaWorld`)
- YaoiHot (`YaoiHot`)
- Zinmanga (`Zinmanga`)

**Genz Toons** is the existing `GenzToons` port, updated for upstream's package
move from `suryascans` to `genztoons`; **GingeRTooN** was a separate removed
package. **HotComics** moved from `src/en` to `src/all` and still has an English
source, so the existing Paperback ID stays. **ToonTop** is a display-name
change for the existing `ToonilyMe` ID.

## Additions and fixes

| New Paperback source | Upstream package | Pass |
| --- | --- | --- |
| 4PornComic | `fourporncomic` | Initial |
| 8Muses (unoriginal) | `eightmusesxxx` | Follow-up |
| Arknights Comics | `arknightscomics` | Follow-up |
| Arven Scans | `arvenscansnet` | Follow-up |
| Aster Scans | `asterscans` | Initial |
| Asuratoons (unoriginal) | `asuratoons` | Follow-up |
| Babes Rater | `babesrater` | Follow-up |
| BabeSource | `babesource` | Follow-up |
| Baetoon | `baetoon` | Follow-up |
| Bakaloli | `bakaloli` | Follow-up |
| CartoonPorn | `cartoonporn` | Initial |
| Character Design References | `characterdesignreferences` | Follow-up |
| ClanManhwa | `clanmanhwa` | Initial |
| Colorized Mangas | `colorizedmangas` | Follow-up |
| Comizy | `comizy` | Initial |
| Complex Bowler | `complexbowler` | Follow-up |
| DesireScans | `desirescans` | Follow-up |
| EAHentai | `eahentai` | Follow-up |
| Fairies vs Tentacles | `fairiesvstentacles` | Initial |
| Fropi | `fropi` | Follow-up |
| HariManga.co.uk | `harimangacouk` | Initial |
| HariManga.us.com | `harimangauscom` | Initial |
| HD Porn Comics | `hdporncomics` | Follow-up |
| Hentai Desi | `hentaidesi` | Initial |
| Hentai.yoga | `hentaiyoga` | Initial |
| Hentai1.io | `hentai1io` | Initial |
| Hentai18 | `hentai18` | Initial |
| Hentai20 (Unoriginal) | `hentai20lol` | Initial |
| HentaiDad | `hentaidad` | Follow-up |
| HentaiDeck | `hentaideck` | Initial |
| HentaiFC | `hentaifc` | Follow-up |
| HentaiForce | `hentaiforce` | Follow-up |
| HentaiFull | `hentaifull` | Follow-up |
| HentaiPill | `hentaipill` | Follow-up |
| Hunlight Comics | `hunlightcomics` | Initial |
| HYPERCOMIC | `hypercomic` | Follow-up |
| ILikeComix | `ilikecomix` | Initial |
| Infinite-Scan | `infinitescan` | Follow-up |
| Inkora | `inkora` | Follow-up |
| Kaiji Manga Online | `kaijimangaonline` | Initial |
| KaliScan.org (unoriginal) | `kaliscanorg` | Initial |
| KaliScans.org (unoriginal) | `kaliscansorg` | Follow-up |
| KeroScans | `keroscans` | Follow-up |
| KunManga.co.uk | `kunmangacouk` | Initial |
| Lgbtics | `lgbtics` | Follow-up |
| LGBToon | `lgbtoon` | Follow-up |
| LoLoBun | `lolobun` | Follow-up |
| Lovesjane Scans | `lovesjanescans` | Initial |
| LuxManga | `luxmanga` | Follow-up |
| Manga Eclipse | `mangaeclipse` | Initial |
| MangaCherri | `mangacherri` | Follow-up |
| MangaHot | `mangahot` | Follow-up |
| MangaMelon | `mangamelon` | Follow-up |
| MangaPark.tv (unoriginal) | `mangaparktv` | Initial |
| Mangastash | `mangastash` | Follow-up |
| ManhuaPlus.top | `manhuaplustop` | Follow-up |
| Manhwa18.today | `manhwa18today` | Initial |
| Manhwa18Dash | `manhwa18dash` | Follow-up |
| Manhwa18TX | `manhwa18tx` | Initial |
| Manhwa210 | `manhwa210` | Initial |
| Manhwaddict | `manhwaddict` | Initial |
| ManhwaFan | `manhwafan` | Initial |
| ManhwaGalaxy | `manhwagalaxy` | Initial |
| ManhwaH | `manhwah` | Follow-up |
| ManhwaHub.to | `manhwahubto` | Initial |
| ManhwaOnline | `manhwaonline` | Initial |
| ManhwaUS | `manhwaus` | Initial |
| ManhwaX (unoriginal) | `manhwax` | Follow-up |
| MyMangaList | `mymangalist` | Follow-up |
| MyReadingComic | `myreadingcomic` | Initial |
| Myth Toons | `mythtoons` | Follow-up |
| Ninko Comics | `ninkocomics` | Follow-up |
| Nortverse | `nortverse` | Follow-up |
| NovelCrow | `novelcrow` | Follow-up |
| NovelDex | `noveldex` | Initial |
| O Translations | `otranslations` | Follow-up |
| OriYami | `oriyami` | Follow-up |
| Pornhwa.me | `pornhwame` | Initial |
| Pornhwa18 | `pornhwa18` | Follow-up |
| Pornhwaz | `pornhwaz` | Initial |
| Read Bleach Manga Online | `readbleachmangaonline` | Initial |
| Read Blue Lock Manga Online | `readbluelockmangaonline` | Initial |
| Read Ichi the Witch Manga Online | `readichithewitchmangaonline` | Initial |
| Read Kagurabachi Manga Online | `readkagurabachimangaonline` | Initial |
| Read Maid Sama Manga Online | `maidsamamangaonline` | Initial |
| Read Sakamoto Days Manga Online | `readsakamotodaysmangaonline` | Initial |
| Read The Beginning After The End Manga Online | `thebeginningaftertheendmangaonline` | Initial |
| Read The Exiled Heavy Knight Manga Online | `theexiledheavyknightmangaonline` | Initial |
| ReadComicsOnline.lol | `readcomicsonlinelol` | Initial |
| ReadManga18 | `readmanga18` | Initial |
| Ruby Comics | `rubycomics` | Follow-up |
| Rule34Comic | `rule34comic` | Follow-up |
| RuriDragon Manga Online | `ruridragonmangaonline` | Initial |
| Snafu Comics | `snafucomic` | Follow-up |
| The Draw Play | `thedrawplay` | Initial |
| The Far Side | `thefarside` | Follow-up |
| The Girl from Random Chatting Manga Online | `thegirlfromrandomchattingmangaonline` | Follow-up |
| The Wandering Inn | `thewanderinginn` | Follow-up |
| Tidal Scans | `tidalscans` | Follow-up |
| Tinyview | `tinyview` | Follow-up |
| Toon Hub | `toonhub` | Follow-up |
| ToonGod (Unoriginal) | `toongodcc` | Initial |
| ToonGrab | `toongrab` | Follow-up |
| Tower Of God Manga Online | `towerofgodmangaonline` | Initial |
| Transfusions | `transfusions` | Follow-up |
| Webtoon Hentai (unoriginal) | `webtoonhentai` | Follow-up |
| WebtoonClub | `webtoonclub` | Follow-up |
| Wildtoon | `wildtoon` | Initial |
| YaoiScan (Unoriginal) | `yaoiscanme` | Initial |
| Yiff Comics (unoriginal) | `yiffcomics` | Follow-up |
| ZinManga.art | `zinmangaart` | Initial |
| ZipComic | `zipcomic` | Initial |

- **Site changes:** updated Aqua Manga's catalog and detail selectors;
  migrated Genz Toons, Mist Scans and Kaizen Scan to KeyoappV2; ported the
  Manhwato, MangaBolt, Luminare Translations and GEDE Comix layouts; migrated
  Ken Scans to the Renascans API and Kun Manga Online and Zinmanga.net to the
  ZinManga.art adapter. Updated domains and mirrors where supported by the
  existing ports.
- **Shared fixes:** fixed KeyoappV2 pagination, Madara chapter lists with
  multiple pages or placeholder links, MangaK chapter-image payloads,
  VineTheme chapter lists containing linked novels, and EZManhwa upload
  dates for newly free chapters. Also fixed mixed-season numbering in Weeb
  Central and opted into Manga District's classic layout.
- **Versions:** upstream version numbers were adopted for individually aligned
  ports when monotonic. Partial updates, inherited fixes, and icon-only updates
  received internal revision bumps. The icon and catalog changes do not imply
  that unported reader changes work.

## Follow-up pass

- Added **59** more adapters for sources with public catalogs and readers.
  These reuse the public HTML, API, and RSC helpers rather than shipping
  manifest-only entries. Where the catalog distinguishes paid or subscriber
  chapters, the adapters list only publicly readable chapters.
- Updated **Bbato** for the current domain and layout, **Magus Manga** to
  the new public API while retaining saved IDs, and **Cocomic** and
  **VyvyManga** for their redesigned HTML. These ports don't imply parity
  for every advanced filter, setting, or reader feature in the Android versions.

## Still pending

**38** English packages are not shipped, including **21** that appeared
after the November snapshot. The access-dependent entries are not included;
the other entries still need implementation or separate review. A source in
this list is not necessarily dead or impossible to port.

Some existing adapters still lack additional upstream reader changes, including
**Comix**, **Temple Scan**, **The Blank**, **MangaHub**, **MangaHere**,
**Webdex Scans**, and **Rinko Comics**. Changes that bypass access controls
or defeat protected readers are outside this port's scope.

| Upstream package | Source name | Snapshot status | Reason not shipped |
| --- | --- | --- | --- |
| `aethonwebcomics` | Aethon Webcomics | Previously present | Needs a separate port or reader review |
| `cathexis` | Cathexis | New | Needs a separate port or reader review |
| `chikari` | Chikari | New | Protected or interactive access flow not ported |
| `coffeemangaunoriginal` | Coffee Manga (Unoriginal) | Previously present | Needs a separate port or reader review |
| `crunchyrollmanga` | Crunchyroll Manga | New | Protected or interactive access flow not ported |
| `dashtoon` | Dashtoon | New | Needs a separate port or reader review |
| `dcuniverseinfinite` | DC Universe Infinite | New | Protected or interactive access flow not ported |
| `dorotoons` | Doro Toons | New | Protected or interactive access flow not ported |
| `dreammanga` | Dream-Manga | New | Protected or interactive access flow not ported |
| `ebookrenta` | EbookRenta | Previously present | Protected or interactive access flow not ported |
| `extrafabulouscomics` | Extra Fabulous Comics | New | Needs a separate port or reader review |
| `fanon` | Fanon | New | Needs a separate port or reader review |
| `futapo` | Futapo | New | Protected or interactive access flow not ported |
| `inkr` | INKR | Previously present | Protected or interactive access flow not ported |
| `kemonocafe` | Kemono Café | New | Needs a separate port or reader review |
| `kensscan` | Kensscan | Previously present | Needs a separate port or reader review |
| `kitsunedawn` | Kitsune Dawn | Previously present | Needs a separate port or reader review |
| `komix` | Komix | Previously present | Needs a separate port or reader review |
| `kotokotek` | Kotokotek | New | Needs a separate port or reader review |
| `lazymonkiscans` | Lazy Monki Scans | New | Needs a separate port or reader review |
| `mangahome` | MangaHome | Previously present | Needs a separate port or reader review |
| `mangamtl` | Manga MTL | New | Needs a separate port or reader review |
| `mangaplaza` | MangaPlaza | Previously present | Needs a separate port or reader review |
| `mangataro` | MangaTaro | Previously present | Needs a separate port or reader review |
| `ocecomic` | OceComic | New | Protected or interactive access flow not ported |
| `pornhwadbreader` | PornhwaDB Reader | Previously present | Needs a separate port or reader review |
| `reinbach` | Reinbach Art | New | Needs a separate port or reader review |
| `schalescans` | Schale Scans | Previously present | Needs a separate port or reader review |
| `tailspace` | Tailspace | Previously present | Needs a separate port or reader review |
| `theinterpretationofshadows` | The Interpretation of Shadows | New | Protected or interactive access flow not ported |
| `toonkotsu` | Toonkotsu | Previously present | Needs a separate port or reader review |
| `toonz` | Toonz/Toonx | Previously present | Needs a separate port or reader review |
| `topmanga` | TopManga | New | Needs a separate port or reader review |
| `toptoon` | Toptoon | New | Protected or interactive access flow not ported |
| `tsukicomics` | Tsuki Comics | New | Needs a separate port or reader review |
| `webnex` | Webnex | Previously present | Needs a separate port or reader review |
| `webtoonlib` | WebtoonLib | Previously present | Protected or interactive access flow not ported |
| `yurivan` | Yurivan | New | Protected or interactive access flow not ported |

## Verification

```sh
npm run tsc -- --noEmit
npm run bundle
npm run test:catalog
```

The catalog test checks the bundle manifest, source folders, icons, and README
for agreement. Reader tests use synthetic HTML, JSON, and RSC fixtures, including
pagination, older IDs, and the omission of locked chapters. They do not verify
live site behavior or Paperback on iOS.
