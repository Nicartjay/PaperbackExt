# Keiyoushi catalog sync — December 22, 2026

Compared [the December 21 snapshot](https://github.com/keiyoushi/extensions-source/tree/57de8bdc4ee2cd81717751d6c7cc4b9fa19045e0)
with [upstream HEAD `3b0a5e26`](https://github.com/keiyoushi/extensions-source/tree/3b0a5e269ddf1284eaf99422f3100951f0aeb9fa)
(`ahead_by: 4`), and reconciled the pending backlog and 7 partially-updated
adapters recorded in [the December 21 sync report](upstream-sync-2026-12-21.md).

This checkout builds **464** sources (**271** Mature, **193** Everyone):
**18** new Paperback sources (from **16** upstream packages) were added,
**18** existing sources were updated, and **0** sources were removed or renamed.

## Upstream delta (`57de8bdc` → `3b0a5e26`)

| Commit | Change | PaperbackExt impact |
| --- | --- | --- |
| `4bd36b9d` | Mangaraw.ai (`ja`): add source (#22136) | Out of scope (non-English) |
| `d6f6c7c5` | Yellownote (`all`): sort amateurs as featured (#22206) | Not ported here |
| `6181245c` | Kodoku Studio (`all`): move to `kodokustudio.com` (#22215) | Not ported here |
| `3b0a5e26` | Vortex Scans / Iken (`en`): HTML reader fallback for HTTP 401 (#22216) | **Ported** (`src/utils/iken/template.ts`, `NyxScans`, `VortexScans`) |

## Additions (18 sources from 16 upstream packages)

| New Paperback source | Paperback ID | Upstream package | Version | Content | Notes |
| --- | --- | --- | --- | --- | --- |
| Aethon Webcomics | `AethonWebcomics` | `aethonwebcomics` | `1.4.1.1` | Everyone | WP REST + HTML; omits Premium episodes / guards `.mf-member-lock` |
| Cathexis | `Cathexis` | `cathexis` | `1.4.0.1` | Mature | Wix HTML + `script#wix-viewer-model`; normalized `wixstatic.com/media/` URLs |
| Extra Fabulous Comics | `ExtraFabulousComics` | `extrafabulouscomics` | `1.4.1.1` | Mature | Single-series comic via public Wix blog v3/v2 JSON APIs |
| Kemono Café | `KemonoCafe` | `kemonocafe` | `1.4.0.1` | Mature | Multi-subdomain WordPress comic archive with date-archive pagination |
| Kensscan | `Kensscan` | `kensscan` | `1.4.66.1` | Mature | `MadaraExtension` subclass (distinct from `KenScans`); public chapters only |
| Kitsune Dawn | `KitsuneDawn` | `kitsunedawn` | `1.4.33.1` | Mature | New reusable `KeyoappLivewireExtension` (`src/utils/keyoapp/livewire.ts`); omits paid rows |
| Komix | `Komix` | `komix` | `1.4.3.1` | Mature | Next.js JSON + RSC (distinct from `Comix`) |
| Kotokotek | `Kotokotek` | `kotokotek` | `1.4.1.1` | Mature | Wix dynamic router + pure-TS stored-DEFLATE gzip helper; 6 public comics only |
| LewdManhwa | `LewdManhwa` | `toonz` | `1.4.8.1` | Mature | Shared `src/utils/toonz/template.ts` (Next.js App Router + RSC) |
| MangaHome | `MangaHome` | `mangahome` | `1.4.1.1` | Mature | `chapterfun.ashx` + pure single-pass Dean-Edwards unpacker (no `eval`) |
| MangaTaro | `MangaTaro` | `mangataro` | `1.4.0.1` | Mature | WP REST + `/auth/*` JSON with self-contained MD5 `_t` UTC-hour token |
| PornhwaDB Reader | `PornhwaDBReader` | `pornhwadbreader` | `1.4.2.1` | Mature | Next.js App Router + `P:`/`S:` Suspense stitcher + RSC page extraction |
| Reinbach Art | `ReinbachArt` | `reinbach` | `1.4.3.1` | Mature | Pure WP REST v2 JSON API |
| Schale Scans | `SchaleScans` | `schalescans` | `1.4.1.1` | Mature | Public Supabase REST (`sb_publishable_...` key) with Show 18+ toggle |
| Tailspace | `Tailspace` | `tailspace` | `1.4.1.1` | Mature | React Router turbo-stream (`src/Tailspace/turbo-stream.ts`) + comic coalescing |
| Toonx | `Toonx` | `toonz` | `1.4.8.1` | Mature | Shared `src/utils/toonz/template.ts` (Next.js App Router + RSC) |
| Toonz | `Toonz` | `toonz` | `1.4.8.1` | Mature | Shared `src/utils/toonz/template.ts` (Next.js App Router + RSC) |
| TopManga | `TopManga` | `topmanga` | `1.4.1.1` | Mature | Public JSON API (`topmanga.world/api/app/v1`) with mirror URL override |

> **Rating note:** Upstream `NSFW` entries (`LewdManhwa`, `PornhwaDB Reader`,
> `Reinbach Art`, `Tailspace`, `Cathexis`, `Kotokotek`) use
> `ContentRating.MATURE` so `README.md` matches the catalog test mapping
> (`tests/catalog-sync.test.mjs`, which maps any non-`MATURE` value to
> `Everyone`).

> **Shared icon note:** Upstream `src/en/toonz` ships a single launcher icon,
> so `Toonz`, `Toonx`, and `LewdManhwa` currently share that icon.

## Updates to existing sources (18 sources)

### Shared template updates (13 sources)

- **Iken HTML reader (`3b0a5e26` / #22216):** Added optional
  `chapterPagesFromHtml` support to `src/utils/iken/template.ts` (selector
  `img[data-reader-page-image], .comic-images-wrapper img`; preserves caller
  `Accept` header in `IkenInterceptor`). Defaults to `false`, so `HiveScans`,
  `OrionScans`, `SanaScans`, and `HijalaScans` keep their existing `/api/chapter`
  behavior.
  - **Nyx Scans** (`NyxScans`, `1.4.33.1` → `1.4.35.1`): enabled `chapterPagesFromHtml: true` (matching upstream `NyxScans.kt`).
  - **Vortex Scans** (`VortexScans`, `1.4.91.1` → `1.4.93.1`): replaced `/api/chapter` (HTTP 401) in standalone `src/VortexScans/main.ts` with HTML reader extraction and removed dead `/api/chapter` DTOs/helpers.
- **MangaHub same-origin GraphQL (`442c35c7` / #20895):** Switched
  `src/utils/mangahub/template.ts` from `https://api.mghcdn.com/graphql` to
  `${baseUrl}/graphql` and removed unused `GRAPHQL_URLS` / `endpointIndex`
  fallback logic.
  - **MangaHub** (`MangaHub`, `1.4.50.1` → `1.4.51.1`, v10)
  - **OneManga.info** (`OneMangaInfo`, `1.4.41.1` → `1.4.42.1`, v1)
  - **1Manga.co**, **MangaFox.fun**, **MangaHere.onl**, **Mangakakalot.fun**,
    **MangaNel**, **MangaOnline.fun**, **MangaPanda.onl**, **MangaReader.site**,
    **MangaToday** (`1.4.40.1` → `1.4.41.1`, v0)

### Standalone adapter updates (5 sources)

- **Webdex Scans** (`WebdexScans`, `1.4.55.1` → `1.4.57.1`): Ported `d9420cd1`
  (#20947) and `8d6379a0` (#20970) — switched Supabase REST to
  `https://apidb.webdexscans.com/rest/v1` with updated public anon key, added
  `status=neq.draft` filters, and sorted Latest client-side by newest embedded
  `chapters(created_at)`.
- **Mangahere** (`MangaHere`, `1.4.24.4` → `1.4.24.5`): Ported `87e541d2`
  (#22032) — loads chapter pages from mobile reader
  `https://m.mangahere.cc/roll_manga/<slug>/` with desktop fallback (removed
  WebView eval), added `images/war.jpg` check and `dropLastIfBroken`, joined
  multiple authors, prepended rating, and added pasted-URL search. Kept the
  3rd version segment because upstream reset `versionCode` to `4`.
- **Rinko Comics** (`RinkoComics`, `1.4.2.3` → `1.4.3.1`): Ported `d7e0e666`
  (#21069) and `8688d9d1` (#21318) — updated browse/search/details/chapter
  pagination for the site redesign (`#cwBrowse`, `#cwChapters`,
  `#cwMoreChapters`, nonce POST) and added pure-JS decoding of public
  `script#cwPages` Base64 + 16-byte XOR JSON payloads (verified on free public
  chapter; `#lock` rejection retained).
- **Temple Scan** (`TempleScan`, `1.4.67.1` → `1.4.67.2`): Partial port of
  `ee4005a3` (#22078) — updated domain from `templetoons.com` to
  `templecomic.com` only. **Skipped:** Turnstile/anti-bot bypass commits
  (`1b708981`, `968d3e88`). Plain `curl` to `/comics` returned HTTP 403, so live
  route compatibility could not be verified without bypassing anti-bot checks.
- **Comix** (`Comix`, `1.4.62.1` → `1.4.62.2`): Partial safe port of
  `d39cb746` (#20795), `87a84db9` (#21550, already trimmed), `8c318eb1`
  (#21594), and `e98db92a` (#21842) — moved `BASE_URL` to `https://comix.li`
  (`SITE_HOSTS = {comix.li, comix.ws, comix.st, comix.to}`), added
  `src/Comix/forms.ts` with validated `min_chap`/`max_chap` filters, and labeled
  groupless/non-official chapters `"Unknown"`. **Skipped:** Turnstile/WAF
  bypasses (`9c66c1f7`, `656a6569`), `fetchSitePage` WAF retry, `mycomix.info`
  hub lookup, and `secure-*.js` rewrite (`128f3103`/`4cdd8948`).

## Still pending / deferred / blocked

### Existing source blocked from upstream parity

- **The Blank** (`TheBlank`, kept at `1.4.57.4`): Upstream `0793b1b5` (#21564)
  and `c5803ad5` (#21607) migrated to a Partner API requiring a
  keiyoushi-issued Partner API key, custom `User-Agent`, and user account login.

### Remaining unshipped English packages (22)

**Out of scope / blocked (18):**

- Newly classified (5):
  - `coffeemangaunoriginal` — HTTP 428 Turnstile + sealed WebView reader (`imperiomanhwa`).
  - `fanon` — login-gated CDN grants (`POST /api/v2/episode/auth/refresh` returns 403 for guests).
  - `mangamtl` — dynamic per-load JS challenge + byte decryption + OCR/translation pipeline.
  - `mangaplaza` — SpeedBinb DRM scrambling + WebView purchase/login paywall.
  - `webnex` — JS-cookie anti-bot interstitial (`wnx_*`) + decoy chapter rows.
- Previously classified protected or interactive access flows (13, unchanged from Dec 21):
  `chikari`, `crunchyrollmanga`, `dcuniverseinfinite`, `dorotoons`,
  `dreammanga`, `ebookrenta`, `futapo`, `inkr`, `ocecomic`,
  `theinterpretationofshadows`, `toptoon`, `webtoonlib`, `yurivan`.

**Deferred for runtime or policy review (4):**

- `dashtoon` — only early episodes are free; requires anonymous Firebase guest
  token signup/refresh for `api.dashtoon.ai`.
- `lazymonkiscans` — public Firestore REST + MangaDex@Home; some images are
  `data:` URIs inside JSON docs (Paperback `interceptResponse` cannot rewrite
  `Content-Type`).
- `toonkotsu` — tall pages are `image/svg+xml` of stacked base64 slices
  requiring Canvas stitching verification, plus static `tkv=1` cookie.
- `tsukicomics` — only chapters 1–3 per series are free (`>3` paywalled), and
  even free chapters require tiled image descrambling.

## Known follow-ups & caveats

- `src/utils/mangahub/template.ts`: `MangaHubInterceptor`'s `else` branch still
  overwrites `accept` with `text/html,...` (pre-existing behavior affecting
  `decryptPages` `/api/chapter-crypto`).
- `NyxScans` and `VortexScans`: HTML reader path skips `/api/chapter` lock
  flags, relying on `getChapters` omitting locked entries.
- `src/RoliaScan/main.ts:815`: pre-existing MD5 bit-length shift wrap bug
  (`>>> (8 * i)` for `i = 0..7`); avoided in `MangaTaro`.
- `src/Komix/main.ts`: verify live whether `/api/images?t=<enc>` requires a
  `Referer` header.

## Verification

```sh
npm run tsc -- --noEmit
npm run bundle
npm run test:catalog
```

Offline checks verify types, bundles, manifest/icon/README agreement, and
synthetic reader fixtures — they do not verify live site access or Paperback on
iOS.
