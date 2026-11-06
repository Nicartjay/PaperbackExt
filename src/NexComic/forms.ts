import {
  AdvancedSearchForm,
  Section,
  SelectRow,
  type JSONObject,
} from "@paperback/types";

export interface NexComicSearchMeta extends JSONObject {
  sort: string[];
  types: string[];
  statuses: string[];
  genres: string[];
}

// Upstream Filters.kt (#20435).
export const SORT_OPTIONS = [
  { id: "viewed", title: "Most Viewed" },
  { id: "newest", title: "Newest" },
];
export const TYPE_OPTIONS = ["Manga", "Manhwa", "Manhua", "Webtoon", "Novel", "Doujinshi", "Other"].map(
  (t) => ({ id: t, title: t }),
);
export const STATUS_OPTIONS = ["Ongoing", "Completed"].map((t) => ({ id: t, title: t }));

export class NexComicSearchForm extends AdvancedSearchForm {
  private sort: string[];
  private types: string[];
  private statuses: string[];
  private genres: string[];

  constructor(
    private readonly genreOptions: { id: string; title: string }[],
    initial?: NexComicSearchMeta,
  ) {
    super();
    this.sort = initial?.sort ?? [];
    this.types = initial?.types ?? [];
    this.statuses = initial?.statuses ?? [];
    this.genres = initial?.genres ?? [];
  }

  async updateSort(v: string[]): Promise<void> {
    this.sort = v;
    this.reloadForm();
  }
  async updateTypes(v: string[]): Promise<void> {
    this.types = v;
    this.reloadForm();
  }
  async updateStatuses(v: string[]): Promise<void> {
    this.statuses = v;
    this.reloadForm();
  }
  async updateGenres(v: string[]): Promise<void> {
    this.genres = v;
    this.reloadForm();
  }

  getSearchQueryMetadata() {
    return {
      searchMeta: {
        sort: this.sort,
        types: this.types,
        statuses: this.statuses,
        genres: this.genres,
      } satisfies NexComicSearchMeta,
    };
  }

  override getSections() {
    type Sel = (value: string[]) => Promise<void>;
    const rows = [
      SelectRow("sort", {
        title: "Sort",
        value: this.sort,
        options: SORT_OPTIONS,
        minItemCount: 0,
        maxItemCount: 1,
        onValueChange: Application.Selector<NexComicSearchForm, Sel>(this, "updateSort"),
      }),
      SelectRow("types", {
        title: "Types",
        value: this.types,
        options: TYPE_OPTIONS,
        minItemCount: 0,
        maxItemCount: TYPE_OPTIONS.length,
        onValueChange: Application.Selector<NexComicSearchForm, Sel>(this, "updateTypes"),
      }),
      SelectRow("statuses", {
        title: "Status",
        value: this.statuses,
        options: STATUS_OPTIONS,
        minItemCount: 0,
        maxItemCount: STATUS_OPTIONS.length,
        onValueChange: Application.Selector<NexComicSearchForm, Sel>(this, "updateStatuses"),
      }),
    ];
    if (this.genreOptions.length > 0) {
      rows.push(
        SelectRow("genres", {
          title: "Genres",
          value: this.genres,
          options: this.genreOptions,
          minItemCount: 0,
          maxItemCount: this.genreOptions.length,
          onValueChange: Application.Selector<NexComicSearchForm, Sel>(this, "updateGenres"),
        }),
      );
    }
    return [Section("filters", rows)];
  }
}
