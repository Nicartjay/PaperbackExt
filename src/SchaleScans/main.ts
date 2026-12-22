import {
  ButtonRow,
  ContentRating,
  Form,
  InputRow,
  LabelRow,
  PaperbackInterceptor,
  Request,
  Response,
  Section,
  ToggleRow,
} from "@paperback/types";
import { getBaseUrlOverride } from "../utils/mangacatalog/settings";
import {
  PublicDataClient,
  PublicDataExtension,
  PublicSeries,
  queryString,
} from "../utils/public-data/template";

const SOURCE_NAME = "Schale Scans";
const DEFAULT_BASE_URL = "https://www.schalescans.com";
const API_URL = "https://xqjjktixlttbqbsdpaxe.supabase.co/rest/v1";
// Public client-side publishable key from Schale Scans' frontend bundle.
const API_KEY = "sb_publishable__ow-g4H00jio3RK5qQaJuA_87iakWRc";
const BASE_URL_KEY = `mangacatalog.baseUrlOverride.${SOURCE_NAME}`;
const SHOW_NSFW_KEY = "schalescans.showNsfw";

interface LatestChapterDto {
  published_at?: string | null;
  created_at: string;
}

interface SeriesDto {
  id: string;
  title: string;
  slug: string;
  cover_url?: string | null;
  is_r18: boolean;
  created_at: string;
  chapters?: LatestChapterDto[];
}

interface AuthorDto {
  name: string;
  role: string;
}

interface LinkDto {
  label: string;
  url: string;
}

interface ReadElsewhereDto {
  label: string;
  url: string;
  from?: number | null;
  to?: number | null;
}

interface SeriesGenreDto {
  genres: { name: string };
}

interface ChapterDto {
  id: string;
  chapter_number: number;
  volume_number?: number | null;
  title?: string | null;
  published_at?: string | null;
  created_at: string;
}

interface SeriesDetailsDto {
  id: string;
  title: string;
  slug: string;
  cover_url?: string | null;
  description?: string | null;
  status?: string | null;
  is_r18: boolean;
  alt_titles?: string[] | null;
  authors?: AuthorDto[] | null;
  series_genres?: SeriesGenreDto[];
  chapters?: ChapterDto[];
  mangadex_id?: string | null;
  anilist_id?: number | null;
  mal_id?: number | null;
  store_links?: LinkDto[] | null;
  read_elsewhere?: ReadElsewhereDto[] | null;
}

interface ChapterPagesDto {
  series: { is_r18: boolean };
  chapter_pages: { object_key: string }[];
}

function getShowNsfw(): boolean {
  const value = Application.getState(SHOW_NSFW_KEY);
  return typeof value === "boolean" ? value : true;
}

function setShowNsfw(value: boolean): void {
  Application.setState(value, SHOW_NSFW_KEY);
}

function setBaseUrlOverride(value: string): void {
  Application.setState(value.trim().replace(/\/+$/, ""), BASE_URL_KEY);
}

function siteDomain(baseUrl: string): string {
  const host = baseUrl
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^(?:www|r18)\./i, "");
  return host || "schalescans.com";
}

function toTitleCase(text: string): string {
  return text
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

function formatNumber(value: number): string {
  return String(value).replace(/\.0$/, "");
}

function latestTimestamp(series: SeriesDto): number {
  const raw =
    series.chapters?.[0]?.published_at ??
    series.chapters?.[0]?.created_at ??
    series.created_at;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? 0 : ms;
}

function seriesShareUrl(baseUrl: string, slug: string, isR18: boolean): string {
  const origin = isR18 ? `https://r18.${siteDomain(baseUrl)}` : baseUrl;
  return `${origin}/manga/${encodeURIComponent(slug)}`;
}

const detailsCache = new Map<
  string,
  { until: number; value: Promise<SeriesDetailsDto> }
>();

async function supabaseGet<T>(
  client: PublicDataClient,
  path: string,
): Promise<T> {
  const { body } = await client.request(
    `${API_URL}${path}`,
    "application/json",
    undefined,
    { apikey: API_KEY },
  );
  return JSON.parse(body) as T;
}

async function fetchSeriesDetails(
  client: PublicDataClient,
  id: string,
): Promise<SeriesDetailsDto> {
  const path =
    "/series" +
    queryString({
      select:
        "id,title,slug,cover_url,description,status,is_r18,alt_titles,authors,mangadex_id,anilist_id,mal_id,store_links,read_elsewhere,series_genres(genres(name)),chapters(id,chapter_number,volume_number,title,published_at,created_at)",
      id: `eq.${id}`,
      "chapters.pages_ready": "eq.true",
      "chapters.order": "chapter_number.desc",
    });
  const cached = detailsCache.get(path);
  if (cached && cached.until > Date.now()) return cached.value;
  if (detailsCache.size >= 128) {
    const oldest = detailsCache.keys().next().value;
    if (oldest !== undefined) detailsCache.delete(oldest);
  }
  const value = supabaseGet<SeriesDetailsDto[]>(client, path).then((rows) => {
    const first = rows[0];
    if (!first) {
      throw new Error("The source did not return details for this series.");
    }
    return first;
  });
  detailsCache.set(path, { until: Date.now() + 30_000, value });
  try {
    return await value;
  } catch (error) {
    if (detailsCache.get(path)?.value === value) detailsCache.delete(path);
    throw error;
  }
}

function toPublicSeries(
  baseUrl: string,
  series: SeriesDetailsDto,
): PublicSeries {
  const links: string[] = [];
  if (series.mangadex_id) {
    links.push(`MangaDex: https://mangadex.org/title/${series.mangadex_id}`);
  }
  if (series.anilist_id) {
    links.push(`AniList: https://anilist.co/manga/${series.anilist_id}`);
  }
  if (series.mal_id) {
    links.push(`MyAnimeList: https://myanimelist.net/manga/${series.mal_id}`);
  }
  for (const link of series.store_links ?? []) {
    links.push(`${link.label}: ${link.url}`);
  }
  for (const entry of series.read_elsewhere ?? []) {
    const range =
      entry.from != null && entry.to != null
        ? ` (Ch. ${formatNumber(entry.from)}–${formatNumber(entry.to)})`
        : "";
    links.push(`${entry.label}: ${entry.url}${range}`);
  }

  const synopsisParts: string[] = [];
  if (series.description?.trim()) synopsisParts.push(series.description.trim());
  if (links.length > 0) synopsisParts.push(`Links:\n${links.join("\n")}`);

  const authors = (series.authors ?? [])
    .filter((a) => a.role === "author")
    .map((a) => a.name)
    .join(", ");
  const artists = (series.authors ?? [])
    .filter((a) => a.role === "artist")
    .map((a) => a.name)
    .join(", ");

  return {
    id: series.id,
    title: series.title,
    cover: series.cover_url,
    author: authors || undefined,
    artist: artists || undefined,
    status: series.status,
    genres: (series.series_genres ?? []).map((g) => toTitleCase(g.genres.name)),
    altTitles: series.alt_titles ?? undefined,
    synopsis: synopsisParts.join("\n\n"),
    sharePath: seriesShareUrl(baseUrl, series.slug, series.is_r18),
  };
}

class MangaDexRefererInterceptor extends PaperbackInterceptor {
  override async interceptRequest(request: Request): Promise<Request> {
    if (request.url.includes("mangadex.org")) {
      request.headers = {
        ...(request.headers ?? {}),
        referer: "https://mangadex.org/",
      };
    }
    return request;
  }

  override async interceptResponse(
    _request: Request,
    _response: Response,
    data: ArrayBuffer,
  ): Promise<ArrayBuffer> {
    return data;
  }
}

class SchaleScansSettingsForm extends Form {
  private override: string;
  private showNsfw: boolean;

  constructor() {
    super();
    this.override = getBaseUrlOverride(SOURCE_NAME) ?? "";
    this.showNsfw = getShowNsfw();
  }

  async updateOverride(value: string): Promise<void> {
    this.override = value;
    setBaseUrlOverride(value);
    this.reloadForm();
  }

  async resetOverride(): Promise<void> {
    this.override = "";
    setBaseUrlOverride("");
    this.reloadForm();
  }

  async updateShowNsfw(value: boolean): Promise<void> {
    this.showNsfw = value;
    setShowNsfw(value);
    this.reloadForm();
  }

  override getSections() {
    const effective =
      this.override.trim().length > 0
        ? this.override.trim().replace(/\/+$/, "")
        : DEFAULT_BASE_URL;

    return [
      Section(
        {
          id: "content",
          footer:
            "Include R18 site series and erotica/pornographic rated series.",
        },
        [
          ToggleRow("show_nsfw", {
            title: "Show 18+ content",
            value: this.showNsfw,
            onValueChange: Application.Selector<
              SchaleScansSettingsForm,
              (value: boolean) => Promise<void>
            >(this, "updateShowNsfw"),
          }),
        ],
      ),
      Section(
        {
          id: "base_url",
          footer:
            "Override the site address if this source has moved to a new " +
            "domain. Leave empty to use the default. Include the scheme, " +
            `e.g. ${DEFAULT_BASE_URL}`,
        },
        [
          InputRow("base_url_input", {
            title: "Base URL",
            value: this.override,
            onValueChange: Application.Selector<
              SchaleScansSettingsForm,
              (value: string) => Promise<void>
            >(this, "updateOverride"),
          }),
          LabelRow("base_url_current", {
            title: "Currently using",
            value: effective,
          }),
          ButtonRow("base_url_reset", {
            title: "Reset to default",
            onSelect: Application.Selector<
              SchaleScansSettingsForm,
              () => Promise<void>
            >(this, "resetOverride"),
          }),
        ],
      ),
    ];
  }
}

class SchaleScansExtension extends PublicDataExtension {
  private readonly refererInterceptor = new MangaDexRefererInterceptor(
    "schaleScansReferer",
  );

  constructor() {
    super({
      name: SOURCE_NAME,
      baseUrl: DEFAULT_BASE_URL,
      contentRating: ContentRating.MATURE,
      langCode: "🇬🇧",
      latest: false,
      sharePath: (id) => `/manga/${encodeURIComponent(id)}`,
      async list(client, page, _order, query) {
        if (page > 1) return { items: [], next: false };
        const showNsfw = getShowNsfw();
        const trimmed = query.trim();
        const path =
          "/series" +
          queryString({
            select:
              "id,title,slug,cover_url,is_r18,created_at,chapters(published_at,created_at)",
            "chapters.pages_ready": "eq.true",
            "chapters.order": "published_at.desc.nullslast",
            "chapters.limit": 1,
            ...(trimmed ? { title: `ilike.*${trimmed}*` } : {}),
            ...(!showNsfw
              ? {
                  is_r18: "eq.false",
                  content_rating: "in.(safe,suggestive)",
                }
              : {}),
          });
        const rows = await supabaseGet<SeriesDto[]>(client, path);
        const sorted = rows
          .filter((series) => (series.chapters?.length ?? 0) > 0)
          .sort((a, b) => latestTimestamp(b) - latestTimestamp(a));
        return {
          items: sorted.map((series) => ({
            id: series.id,
            title: series.title,
            cover: series.cover_url,
            sharePath: seriesShareUrl(
              client.baseUrl,
              series.slug,
              series.is_r18,
            ),
          })),
          next: false,
        };
      },
      async details(client, id) {
        return toPublicSeries(client.baseUrl, await fetchSeriesDetails(client, id));
      },
      async chapters(client, id) {
        const series = await fetchSeriesDetails(client, id);
        return (series.chapters ?? []).map((chapter) => {
          const vol =
            chapter.volume_number != null
              ? `Vol. ${formatNumber(chapter.volume_number)} `
              : "";
          const num = formatNumber(chapter.chapter_number);
          const suffix = chapter.title ? `: ${chapter.title}` : "";
          return {
            id: chapter.id,
            number: chapter.chapter_number,
            title: `${vol}Ch. ${num}${suffix}`,
            date: chapter.published_at ?? chapter.created_at,
          };
        });
      },
      async pages(client, chapterId) {
        const path =
          "/chapters" +
          queryString({
            select: "series(is_r18),chapter_pages(object_key)",
            id: `eq.${chapterId}`,
            "chapter_pages.order": "page_number.asc",
          });
        const rows = await supabaseGet<ChapterPagesDto[]>(client, path);
        const data = rows[0];
        if (!data) return [];
        const domain = siteDomain(client.baseUrl);
        const host = data.series.is_r18
          ? `https://img-r18.${domain}`
          : `https://img.${domain}`;
        return (data.chapter_pages ?? []).map(
          (page) => `${host}/${page.object_key}`,
        );
      },
    });
  }

  override async initialise(): Promise<void> {
    await super.initialise();
    this.refererInterceptor.registerInterceptor();
  }

  override async getSettingsForm(): Promise<Form> {
    return new SchaleScansSettingsForm();
  }
}

export const SchaleScans = new SchaleScansExtension();
