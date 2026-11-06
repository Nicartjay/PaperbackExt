import {
  AdvancedSearchForm,
  Section,
  SelectRow,
  type JSONObject,
} from "@paperback/types";

export interface RenascansSearchMeta extends JSONObject {
  sort: string[];
  genres: string[];
}

// Upstream Filters.kt (#20701).
export const SORT_OPTIONS = [
  { id: "newest", title: "Latest update" },
  { id: "popular", title: "Popular" },
  { id: "title", title: "A - Z" },
  { id: "chapters", title: "Most chapters" },
];

export class RenascansSearchForm extends AdvancedSearchForm {
  private sort: string[];
  private genres: string[];

  constructor(
    private readonly genreOptions: { id: string; title: string }[],
    initial?: RenascansSearchMeta,
  ) {
    super();
    this.sort = initial?.sort ?? [];
    this.genres = initial?.genres ?? [];
  }

  async updateSort(v: string[]): Promise<void> {
    this.sort = v;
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
        genres: this.genres,
      } satisfies RenascansSearchMeta,
    };
  }

  override getSections() {
    type Sel = (value: string[]) => Promise<void>;
    const sections = [
      SelectRow("sort", {
        title: "Sort by",
        value: this.sort,
        options: SORT_OPTIONS,
        minItemCount: 0,
        maxItemCount: 1,
        onValueChange: Application.Selector<RenascansSearchForm, Sel>(this, "updateSort"),
      }),
    ];
    if (this.genreOptions.length > 0) {
      sections.push(
        SelectRow("genres", {
          title: "Genres",
          value: this.genres,
          options: this.genreOptions,
          minItemCount: 0,
          maxItemCount: this.genreOptions.length,
          onValueChange: Application.Selector<RenascansSearchForm, Sel>(this, "updateGenres"),
        }),
      );
    }
    return [Section("filters", sections)];
  }
}
