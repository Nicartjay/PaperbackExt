import { ContentRating } from "@paperback/types";
import { load } from "cheerio";
import {
  PublicDataClient,
  PublicDataExtension,
  PublicSeries,
  queryString,
  segment,
} from "../utils/public-data/template";

interface TermDto {
  taxonomy: string;
  name: string;
}

interface SeriesDto {
  slug: string;
  title: { rendered: string };
  meta: {
    webcomic_status?: string;
    webcomic_series_card_image_id?: number;
    webcomic_series_description?: string;
    webcomic_logline?: string;
    webcomic_age_rating?: string;
    webcomic_update_cadence?: string;
    webcomic_update_day?: string;
  };
  _embedded?: { "wp:term"?: TermDto[][] };
}

interface MediaDto {
  id: number;
  source_url: string;
}

interface EpisodeSeriesDto {
  meta?: { webcomic_series_id?: number };
}

interface EpisodeDateDto {
  id: number;
  date_gmt?: string;
}

const SERIES_FIELDS = [
  "slug",
  "title",
  "_links",
  "_embedded",
  "meta.webcomic_status",
  "meta.webcomic_series_card_image_id",
  "meta.webcomic_series_description",
  "meta.webcomic_logline",
  "meta.webcomic_age_rating",
  "meta.webcomic_update_cadence",
  "meta.webcomic_update_day",
].join(",");

function decodeHtmlText(html: string): string {
  return load(html).text().trim();
}

function titleCase(value: string | undefined): string {
  if (!value) return "";
  return value
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function termNames(series: SeriesDto, taxonomy: string): string[] {
  return (series._embedded?.["wp:term"] ?? [])
    .flat()
    .filter((t) => t.taxonomy === taxonomy)
    .map((t) => decodeHtmlText(t.name))
    .filter(Boolean);
}

function formatSynopsis(meta: SeriesDto["meta"]): string {
  const schedule = [meta.webcomic_update_cadence, meta.webcomic_update_day]
    .filter(Boolean)
    .map((p) => titleCase(p))
    .join(" on ");
  const launch = meta.webcomic_status === "coming_soon" ? "Coming Soon" : "";
  const info = [launch, titleCase(meta.webcomic_age_rating), schedule]
    .filter(Boolean)
    .join(" · ");

  const paragraphs = meta.webcomic_series_description
    ? (() => {
        const $desc = load(meta.webcomic_series_description);
        return $desc("p")
          .map((_, p) => $desc(p).text().trim())
          .get()
          .filter(Boolean);
      })()
    : [];
  const logline = meta.webcomic_logline?.trim() ?? "";
  const tagline = logline && !paragraphs.includes(logline) ? logline : "";
  return [info, tagline, ...paragraphs].filter(Boolean).join("\n\n");
}

function mapStatus(raw: string | undefined): string {
  switch (raw) {
    case "ongoing":
      return "Ongoing";
    case "hiatus":
    case "between_seasons":
      return "Hiatus";
    case "complete":
      return "Completed";
    default:
      return "Unknown";
  }
}

async function fetchCovers(
  client: PublicDataClient,
  ids: number[],
): Promise<Map<number, string>> {
  const unique = [...new Set(ids.filter((n) => Number.isFinite(n) && n > 0))];
  const covers = new Map<number, string>();
  if (!unique.length) return covers;
  const media = await client.json<MediaDto[]>(
    `/wp-json/wp/v2/media${queryString({
      include: unique.join(","),
      per_page: 100,
      _fields: "id,source_url",
    })}`,
  );
  for (const item of media) {
    if (item.source_url) covers.set(item.id, item.source_url);
  }
  return covers;
}

function toPublicSeries(
  series: SeriesDto,
  covers: Map<number, string>,
): PublicSeries {
  const writers = termNames(series, "webcomic_writer");
  const artists = termNames(series, "webcomic_artist");
  return {
    id: series.slug,
    title: decodeHtmlText(series.title.rendered),
    cover: series.meta.webcomic_series_card_image_id
      ? covers.get(series.meta.webcomic_series_card_image_id)
      : undefined,
    author: writers.length ? writers.join(", ") : undefined,
    artist: artists.length ? artists.join(", ") : undefined,
    genres: termNames(series, "webcomic_genre"),
    synopsis: formatSynopsis(series.meta),
    status: mapStatus(series.meta.webcomic_status),
  };
}

async function fetchSeriesPage(
  client: PublicDataClient,
  params: Record<string, string | number | undefined>,
  page: number,
): Promise<{ items: PublicSeries[]; next: boolean }> {
  const path = `/wp-json/wp/v2/webcomic_series${queryString({
    per_page: 24,
    _embed: "wp:term",
    _fields: SERIES_FIELDS,
    page,
    ...params,
  })}`;
  const { body, headers } = await client.request(path, "application/json");
  const rows = JSON.parse(body) as SeriesDto[];
  const totalPages = Number(
    headers["x-wp-totalpages"] ?? headers["X-WP-TotalPages"] ?? 0,
  );
  const covers = await fetchCovers(
    client,
    rows.map((r) => r.meta.webcomic_series_card_image_id ?? 0),
  );
  return {
    items: rows.map((row) => toPublicSeries(row, covers)),
    next: page < totalPages,
  };
}

export const AethonWebcomics = new PublicDataExtension({
  name: "Aethon Webcomics",
  baseUrl: "https://aethonwebcomics.com",
  contentRating: ContentRating.EVERYONE,
  langCode: "🇬🇧",
  latest: true,
  rateLimit: { numberOfRequests: 2, bufferInterval: 1 },
  sharePath: (id) => `/webcomics/${segment(id)}/`,
  async list(client, page, order, q) {
    if (order === "latest" && !q) {
      const episodes = await client.json<EpisodeSeriesDto[]>(
        `/wp-json/wp/v2/webcomic_episode${queryString({
          per_page: 100,
          _fields: "meta.webcomic_series_id",
        })}`,
      );
      const ids = [
        ...new Set(
          episodes
            .map((e) => e.meta?.webcomic_series_id)
            .filter((n): n is number => typeof n === "number" && n > 0),
        ),
      ];
      if (!ids.length) return { items: [], next: false };
      return fetchSeriesPage(
        client,
        { include: ids.join(","), orderby: "include", order: "asc" },
        page,
      );
    }
    return fetchSeriesPage(
      client,
      {
        orderby: "date",
        order: order === "popular" ? "asc" : "desc",
        search: q || undefined,
      },
      page,
    );
  },
  async details(client, id) {
    const result = await fetchSeriesPage(client, { slug: id }, 1);
    const first = result.items[0];
    if (!first) throw new Error("Series not found on Aethon Webcomics.");
    return first;
  },
  async chapters(client, id) {
    const $ = await client.html(`/webcomics/${segment(id)}/`);
    const cards: {
      slug: string;
      title: string;
      number?: number;
      episodeId: number;
    }[] = [];

    $("[data-webcomic-episode-page] .modfarm-webcomic-episode-card").each(
      (_, el) => {
        const card = $(el);
        // Omit Premium episodes (public chapters only).
        const metaText = card.find(".modfarm-webcomic-episode-card-meta").text();
        if (/premium/i.test(metaText)) return;

        const href = card.find("a[href]").first().attr("href") ?? "";
        const match = href.match(/\/comic-episode\/([^/?#]+)/i);
        const slug = match?.[1];
        if (!slug) return;

        const title = card
          .find(".modfarm-webcomic-episode-card-title")
          .first()
          .text()
          .trim();
        const numRaw = card
          .find(".modfarm-webcomic-episode-number")
          .first()
          .text()
          .trim()
          .replace(/^#/, "");
        const num = numRaw ? Number(numRaw) : NaN;
        const epId = Number((card.attr("id") ?? "").replace(/^webcomic-episode-/, ""));

        cards.push({
          slug,
          title,
          number: Number.isFinite(num) ? num : undefined,
          episodeId: Number.isFinite(epId) ? epId : 0,
        });
      },
    );

    const dateMap = new Map<number, string>();
    const epIds = [...new Set(cards.map((c) => c.episodeId).filter((n) => n > 0))];
    for (let i = 0; i < epIds.length; i += 100) {
      const chunk = epIds.slice(i, i + 100);
      try {
        const rows = await client.json<EpisodeDateDto[]>(
          `/wp-json/wp/v2/webcomic_episode${queryString({
            include: chunk.join(","),
            per_page: 100,
            _fields: "id,date_gmt",
          })}`,
        );
        for (const row of rows) {
          if (row.date_gmt) dateMap.set(row.id, `${row.date_gmt}Z`);
        }
      } catch {
        // Dates are optional metadata; keep chapters if date lookup fails.
      }
    }

    return cards.map((c) => ({
      id: c.slug,
      title: c.title,
      number: c.number,
      date: dateMap.get(c.episodeId),
    }));
  },
  async pages(client, chapterId) {
    const $ = await client.html(`/comic-episode/${segment(chapterId)}/`);
    if ($(".mf-member-lock").length > 0) {
      throw new Error("Premium episode is not publicly readable.");
    }
    const pages: string[] = [];
    $("[data-webcomic-reader] img[data-panel-img]").each((_, img) => {
      const src = $(img).attr("src")?.trim();
      if (src) pages.push(src);
    });
    return pages;
  },
});
