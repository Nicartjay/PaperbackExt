import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const bytes = (value) => new TextEncoder().encode(value).buffer;
const text = (value) => new TextDecoder().decode(value);
const clone = (value) => JSON.parse(JSON.stringify(value));

// Exercise the actual bundled adapter without contacting any source site.
function fixture(id, responses) {
  const calls = [];
  const state = new Map();
  const context = {
    Buffer, URL, URLSearchParams, TextDecoder, TextEncoder, setTimeout, clearTimeout,
    Application: {
      getState: (key) => state.get(key),
      setState: (value, key) => state.set(key, value),
      arrayBufferToUTF8String: text,
      base64Encode: (value) => Buffer.from(value).toString("base64"),
      base64Decode: (value) => Buffer.from(value, "base64").toString("utf8"),
      scheduleRequest: async (request) => {
        calls.push({ url: request.url, method: request.method, body: request.body });
        assert.ok(Object.hasOwn(responses, request.url), `Unexpected request: ${request.url}`);
        const reply = responses[request.url];
        return typeof reply === "string"
          ? [{ status: 200, headers: {} }, bytes(reply)]
          : [{ status: reply.status ?? 200, headers: reply.headers ?? {} }, bytes(reply.body ?? "")];
      },
    },
  };
  const adapter = runInNewContext(
    `${read(`bundles/${id}/index.js`)}\nsource[${JSON.stringify(id)}];`,
    context,
    { filename: `${id}/index.js`, displayErrors: false },
  );
  assert.ok(adapter, `${id} isn't exported by its bundle`);
  return { adapter, calls };
}

test("source folders, generated bundles and README describe the same catalog", () => {
  const manifest = JSON.parse(read("bundles/versioning.json"));
  const sourceIds = readdirSync(new URL("src/", root), { withFileTypes: true })
    .filter(({ name }) => existsSync(new URL(`src/${name}/pbconfig.ts`, root)))
    .map(({ name }) => name).sort();
  const bundleIds = readdirSync(new URL("bundles/", root), { withFileTypes: true })
    .filter((dir) => dir.isDirectory()).map(({ name }) => name).sort();
  assert.deepEqual(manifest.sources.map(({ id }) => id).sort(), sourceIds);
  assert.deepEqual(bundleIds, sourceIds);

  const readme = read("README.md");
  const table = readme.split("## Available Sources")[1].split("\n## ")[0];
  const rows = table.split("\n").flatMap((line) => {
    const match = /^\| (.+?) \| (\d+\.\d+\.\d+\.\d+) \| (Mature|Everyone) \|/.exec(line);
    return match ? [match.slice(1).join("\t")] : [];
  });
  const expected = manifest.sources.map(({ name, version, contentRating }) =>
    `${name}\t${version}\t${contentRating === "MATURE" ? "Mature" : "Everyone"}`);
  assert.deepEqual(rows.sort(), expected.sort());

  for (const { id, icon, version } of manifest.sources) {
    assert.ok(existsSync(new URL(`bundles/${id}/index.js`, root)), id);
    const info = JSON.parse(read(`bundles/${id}/info.json`));
    assert.equal(info.version, version, id);
    const image = readFileSync(new URL(`bundles/${id}/static/${icon}`, root));
    assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", id);
  }
});

test("Yii listing follows its search route and deduplicates chapter links", async () => {
  const base = "https://4porncomic.com";
  const { adapter } = fixture("FourPornComic", {
    [`${base}/search/?q=Sample%20%26%20Story&page=1`]: `<div class="list">
      <div class="list-item"><h3 class="item-title"><a href="/comic/sample/">Sample Story</a></h3>
      <div class="item-img"><img src="/cover.jpg"></div></div>
      </div><ul id="pagination"><li class="next"><a href="?page=2">Next</a></li></ul>`,
    [`${base}/comic/sample/`]: `<h1 class="main-info-title">Sample Story</h1>
      <ul class="chapter-list">
      <li><a href="/comic/sample/chapter-2/"><span class="chapter-name">Chapter 2</span></a></li>
      <li><a href="/comic/sample/chapter-2/">Duplicate</a></li>
      <li><a href="https://other.example/chapter-1">Off-site link</a></li>
      </ul>`,
    [`${base}/comic/sample/chapter-2/`]: `<div class="read-content">
      <img data-src="/page.jpg" src="data:image/gif;base64,AA=="><img src="/page.jpg"></div>`,
  });
  const found = await adapter.getSearchResults({ title: "Sample & Story" }, undefined);
  assert.equal(found.items[0].mangaId, "/comic/sample/");
  assert.equal(found.metadata.page, 2);
  const title = await adapter.getMangaDetails(found.items[0].mangaId);
  const chapters = await adapter.getChapters(title);
  assert.deepEqual(clone(chapters.map(({ chapNum }) => chapNum)), [2]);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapters[0])).pages), [`${base}/page.jpg`]);
});

test("ZinManga.art keeps the old manga ID and reads both chapter-list pages", async () => {
  const base = "https://www.zinmanga.net";
  const reply = (chapters) => JSON.stringify({ data: { last_page: 2, chapters } });
  const { adapter, calls } = fixture("ZinmangaNet", {
    [`${base}/manga/demo`]: `<div class="post-title"><h1>Demo</h1></div>`,
    [`${base}/api/comics/demo/chapters?per_page=100&order=desc&page=1`]: reply([
      { chapter_slug: "chapter-3", chapter_name: "Chapter 3", chapter_num: 3 },
    ]),
    [`${base}/api/comics/demo/chapters?per_page=100&order=desc&page=2`]: reply([
      { chapter_slug: "chapter-3", chapter_name: "Chapter 3", chapter_num: 3 },
      { chapter_slug: "chapter-2", chapter_name: "Chapter 2", chapter_num: 2 },
    ]),
    [`${base}/manga/demo/chapter-2/`]: `<div class="reading-content">
      <div class="page-break"><img src="/image.png"></div></div>`,
  });
  const title = await adapter.getMangaDetails("demo");
  const chapters = await adapter.getChapters(title);
  assert.equal(title.mangaId, "demo");
  assert.deepEqual(clone(chapters.map(({ chapterId }) => chapterId)), ["chapter-3", "chapter-2"]);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapters[1])).pages), [`${base}/image.png`]);
  assert.equal(calls.length, 4);
});

test("Madara paged chapters stop on a repeated page and omit placeholder links", async () => {
  const base = "https://lovesjane.site/manga/demo";
  const row = (n) => `<li class="wp-manga-chapter"><a href="${base}/chapter-${n}/">Chapter ${n}</a></li>`;
  const { adapter, calls } = fixture("LovesjaneScans", {
    [base]: "<main></main>",
    [`${base}/ajax/chapters/?t=1`]: `<ul>${row(3)}<li class="wp-manga-chapter"><a href="#">Locked</a></li></ul>`,
    [`${base}/ajax/chapters/?t=2`]: `<ul>${row(2)}</ul>`,
    [`${base}/ajax/chapters/?t=3`]: `<ul>${row(2)}</ul>`,
  });
  const chapters = await adapter.getChapters({ mangaId: "demo" });
  assert.deepEqual(clone(chapters.map(({ chapterId }) => chapterId)), ["chapter-3", "chapter-2"]);
  assert.deepEqual(calls.map(({ method }) => method), ["GET", "POST", "POST", "POST"]);
});

test("MangaBolt resolves an exact saved series slug and reads the redesigned chapter list", async () => {
  const base = "https://mangabolt.com";
  const { adapter } = fixture("MangaBolt", {
    [`${base}/search?page=1&q=sample%20story`]: `<article class="series-card">
      <h3><a href="/series/42/sample-story">Sample Story</a></h3></article>`,
    [`${base}/series/42/sample-story`]: `<section class="series-overview"><h1>Sample Story</h1></section>`,
    [`${base}/series/42/sample-story?chapters=all`]: `<ol data-full-chapters><li data-chapter-entry>
      <a href="/chapters/99"><span class="chapter-row-copy">Chapter 9</span>
      <time datetime="2026-12-20"></time></a></li></ol>`,
    [`${base}/chapters/99`]: `<div data-reader-stage><div data-page-slot><img src="/page.png"></div></div>`,
  });
  const title = await adapter.getMangaDetails("manga/sample-story");
  assert.equal(title.mangaId, "manga/sample-story");
  assert.equal(title.mangaInfo.shareUrl, `${base}/series/42/sample-story`);
  const [chapter] = await adapter.getChapters(title);
  assert.equal(chapter.sourceManga.mangaId, title.mangaId);
  assert.equal(chapter.chapterId, "/chapters/99");
  assert.equal(chapter.publishDate.toISOString(), "2026-12-20T00:00:00.000Z");
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), [`${base}/page.png`]);
});

test("a SoloManga source has a non-empty root ID and ignores non-reader image hosts", async () => {
  const base = "https://w4.theexiledheavyknight.com";
  const { adapter } = fixture("ReadTheExiledHeavyKnightMangaOnline", {
    [`${base}/`]: `<meta property="og:image" content="${base}/cover.png">
      <ul class="scroll-sm"><li><a href="/chapter/3"><span>Chapter 3</span></a></li></ul>`,
    [`${base}/chapter/3`]: `<div class="entry-content">
      <img src="https://evil.example/theexiledheavyknight.com/pixel.png">
      <img src="https://pic.readkakegurui.com/3.jpg"></div>`,
  });
  const { items } = await adapter.getSearchResults({ title: "Knight" }, undefined);
  assert.equal(items[0].mangaId, "/");
  const [chapter] = await adapter.getChapters({ mangaId: "/" });
  assert.equal(chapter.chapNum, 3);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), ["https://pic.readkakegurui.com/3.jpg"]);
});

test("MangaK accepts the new pages payload and retains support for images", async () => {
  const base = "https://comizy.io";
  const html = (initialChapter) => `<script id="__NEXT_DATA__" type="application/json">
    ${JSON.stringify({ props: { pageProps: { initialChapter } } })}
    </script>`;
  const { adapter } = fixture("Comizy", {
    [`${base}/read/demo/1`]: html({ images: [], pages: [{ url: "/new.jpg" }] }),
    [`${base}/read/demo/2`]: html({ images: ["/old.jpg"] }),
  });
  const sourceManga = { mangaId: "demo" };
  const first = await adapter.getChapterDetails({ chapterId: "read/demo/1", sourceManga });
  const second = await adapter.getChapterDetails({ chapterId: "read/demo/2", sourceManga });
  assert.deepEqual(clone(first.pages), [`${base}/new.jpg`]);
  assert.deepEqual(clone(second.pages), [`${base}/old.jpg`]);
});

const flight = (value) => `<script>self.__next_f.push(${JSON.stringify([1, `1:${JSON.stringify(value)}\n`])})</script>`;

test("ReadComicsOnline.lol parses its public catalog, issue list and image rows", async () => {
  const base = "https://readcomicsonline.lol";
  const { adapter } = fixture("ReadComicsOnlineLol", {
    [`${base}/comics`]: flight({ comics: [{ slug: "sample", title: "Sample Comic", status: "completed" }] }),
    [`${base}/comic/sample`]: `<script type="application/ld+json">{"@type":"ComicSeries","name":"Sample Comic"}</script>`
      + flight({ issues: [{ slug: "1", title: "Issue 1" }] }),
    [`${base}/comic/sample/1`]: flight({ pages: [{ url: "/page.png" }] }),
  });
  const { items } = await adapter.getSearchResults({ title: "Sample Comic" });
  const title = await adapter.getMangaDetails(items[0].mangaId);
  assert.equal(title.mangaInfo.status, "Completed");
  const [issue] = await adapter.getChapters(title);
  assert.equal(issue.chapNum, 1);
  assert.deepEqual(clone((await adapter.getChapterDetails(issue)).pages), [`${base}/page.png`]);
});

test("Tidal Scans searches aliases and keeps joined image strips in reading order", async () => {
  const base = "https://tidalscans.com";
  const series = { slug: "example", title: "Example Series", altTitles: [{ text: "Also Called Demo" }], cover: { webp: "/cover.webp" } };
  const { adapter } = fixture("TidalScans", {
    [`${base}/api/v1/series.json`]: JSON.stringify({ series: [series] }),
    [`${base}/api/v1/series/example.json`]: JSON.stringify({ ...series, chapterList: [{ number: "2.5", published: "2026-12-21", groups: ["Example Team"] }] }),
    [`${base}/api/v1/series/example/chapters/2.5.json`]: JSON.stringify({
      images: [{ src: { webp: { 320: "/small.webp", 1200: "/first.webp" } } }, { src: { webp: { 800: "/second.webp" } } }],
    }),
  });
  const { items } = await adapter.getSearchResults({ title: "called demo" }, undefined);
  assert.equal(items[0].mangaId, "example");
  const title = await adapter.getMangaDetails(items[0].mangaId);
  const [chapter] = await adapter.getChapters(title);
  assert.equal(chapter.chapNum, 2.5);
  assert.equal(chapter.version, "Example Team");
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), [`${base}/first.webp`, `${base}/second.webp`]);
});

test("Toon Hub lists free episodes and never requests a locked reader page", async () => {
  const base = "https://toon-hub.com";
  const episodes = [
    { slug: "public", title: "Chapter 1", episodeNumber: 1, accessType: "free" },
    { slug: "premium", title: "Chapter 2", episodeNumber: 2, accessType: "paid" },
  ];
  const { adapter, calls } = fixture("ToonHub", {
    [`${base}/comics/demo/`]: flight({ slug: "demo", title: "Demo", episodes }),
    [`${base}/comics/demo/public/`]: flight({ panels: [{ index: 2, url: "/2.webp" }, { index: 1, url: "/1.webp" }] }),
  });
  const sourceManga = await adapter.getMangaDetails("demo");
  const chapters = await adapter.getChapters(sourceManga);
  assert.deepEqual(clone(chapters.map((entry) => entry.chapterId)), ["public"]);
  const details = await adapter.getChapterDetails(chapters[0]);
  assert.deepEqual(clone(details.pages), [`${base}/1.webp`, `${base}/2.webp`]);
  await assert.rejects(adapter.getChapterDetails({ chapterId: "premium", sourceManga }), /source website/);
  assert.ok(calls.every(({ url }) => !url.includes("/premium/")));
});

test("Fropi forwards the API cursor and hides chapters marked locked", async () => {
  const api = "https://api.fropi.net/v1";
  const { adapter } = fixture("Fropi", {
    [`${api}/series?limit=50&q=demo`]: JSON.stringify({ items: [{ slug: "demo", title: "Demo" }], nextCursor: "next+page" }),
    [`${api}/series?limit=50&q=demo&cursor=next%2Bpage`]: JSON.stringify({ items: [{ slug: "second", title: "Demo II" }] }),
    [`${api}/series/demo/chapters?limit=50`]: JSON.stringify({ items: [
      { id: "sample", title: "Chapter 1", number: 1, access: { locked: false } },
      { id: "paid", title: "Chapter 2", number: 2, access: { locked: true } },
    ] }),
  });
  const result = await adapter.getSearchResults({ title: "demo" }, undefined);
  assert.equal(result.metadata.cursor, "next+page");
  const final = await adapter.getSearchResults({ title: "demo" }, result.metadata);
  assert.equal(final.items[0].mangaId, "second");
  assert.equal(final.metadata, undefined);
  const chapters = await adapter.getChapters({ mangaId: "demo" });
  assert.deepEqual(clone(chapters.map((entry) => entry.chapterId)), ["sample"]);
});

test("Magus Manga preserves Iken IDs and orders imported images by filename", async () => {
  const api = "https://api.magustoon.org/api";
  const { adapter } = fixture("MagusManga", {
    [`${api}/v1/series/demo`]: JSON.stringify({ id: 9, slug: "demo", title: "Demo" }),
    [`${api}/v2/series/demo/chapters?limit=100`]: JSON.stringify({ data: [
      { id: 1, slug: "chapter-one", number: 1, requiresPurchase: false },
      { id: 2, slug: "chapter-two", number: 2, requiresPurchase: true },
    ] }),
    [`${api}/v1/series/demo/chapters/chapter-one`]: JSON.stringify({ images: [
      { url: "https://media.example/002.webp", order: 1 },
      { url: "https://media.example/page-001.webp", order: 2 },
    ] }),
  });
  const title = await adapter.getMangaDetails("demo#9");
  assert.equal(title.mangaId, "demo#9");
  const [chapter, locked] = await adapter.getChapters(title);
  assert.equal(locked, undefined);
  assert.equal(chapter.chapterId, "/series/demo/chapter-one#1");
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), [
    "https://media.example/page-001.webp", "https://media.example/002.webp",
  ]);
});

test("Arknights Comics reuses its public episode API without mixing episodes", async () => {
  const base = "https://arknights.global";
  const comic = { name: "Example & Side Story", smallImage: ["/1.jpg"] };
  const episode = { name: comic.name, chapter: 2, detailsName: "Episode 2", detailsContent: ["/page.webp"] };
  const payload = (rows) => JSON.stringify({ data: { rows } });
  const query = "name=Example%20%26%20Side%20Story&index=1&size=9999";
  const { adapter } = fixture("ArknightsComics", {
    [`${base}/api/resource/comic/list`]: payload([comic]),
    [`${base}/api/resource/comic/details?${query}`]: payload([episode]),
    [`${base}/api/resource/comic/details?${query}&chapter=2`]: payload([episode, { ...episode, chapter: 1, detailsContent: ["/wrong.webp"] }]),
  });
  const { items } = await adapter.getSearchResults({ title: "Side" }, undefined);
  const [chapter] = await adapter.getChapters({ mangaId: items[0].mangaId });
  assert.equal(chapter.chapNum, 2);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), [`${base}/page.webp`]);
});

test("HYPERCOMIC reads public episodes without opening purchase-dialog entries", async () => {
  const base = "https://play.hypercomic.io";
  const { adapter, calls } = fixture("Hypercomic", {
    [`${base}/Webtoon/episode/21/1/`]: `<script>let totalPage = 1;</script>
      <div class="webtoon_list_type_06">
        <a onclick="viewPage('10')"><span class="title">Public</span></a>
        <a onclick="webtoonpay('11')"><span class="title">Paid</span></a>
      </div>`,
    [`${base}/Webtoon/episodeview/21/10/1/1/asc`]: `<div class="webtoon_view"><img src="/public.webp"></div>`,
  });
  const sourceManga = { mangaId: "21" };
  const chapters = await adapter.getChapters(sourceManga);
  assert.deepEqual(clone(chapters.map((chapter) => chapter.chapterId)), ["10"]);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapters[0])).pages), [`${base}/public.webp`]);
  await assert.rejects(adapter.getChapterDetails({ chapterId: "11", sourceManga }), /marked as free/);
  assert.ok(calls.every((request) => !request.url.includes("/episodeview/21/11")));
});

test("ordinary Qwik JSON loader pages resolve table references and preserve image order", async () => {
  const base = "https://pornhwa18.com";
  function qData(value) {
    const _objs = [];
    function insert(it) {
      const index = _objs.length;
      _objs.push(null);
      _objs[index] = Array.isArray(it) ? it.map(insert)
        : it && typeof it === "object" ? Object.fromEntries(Object.entries(it).map(([key, child]) => [key, insert(child)]))
          : it;
      return index.toString(36);
    }
    const _entry = insert({ loaders: { reader: value } });
    return JSON.stringify({ _objs, _entry });
  }
  const { adapter } = fixture("Pornhwa18", {
    [`${base}/comic/demo/q-data.json`]: qData({ slug: "demo", title: "Demo", chapters: [{ chapter: 2 }] }),
    [`${base}/comic/demo/chapter-2/q-data.json`]: qData({ data: { chapters: [{ images: { 10: { src: "/last.webp" }, 2: { src: "/first.webp" } } }] } }),
  });
  const title = await adapter.getMangaDetails("demo");
  const [chapter] = await adapter.getChapters(title);
  assert.equal(chapter.chapNum, 2);
  assert.deepEqual(clone((await adapter.getChapterDetails(chapter)).pages), [`${base}/first.webp`, `${base}/last.webp`]);
});
