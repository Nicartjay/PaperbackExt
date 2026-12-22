import {
  AdvancedSearchForm,
  InputRow,
  Section,
  type JSONObject,
} from "@paperback/types";

export interface ComixSearchMeta extends JSONObject {
  minChap: string;
  maxChap: string;
}

export class ComixSearchForm extends AdvancedSearchForm {
  private minChap: string;
  private maxChap: string;

  constructor(initialMeta?: ComixSearchMeta) {
    super();
    this.minChap = initialMeta?.minChap ?? "";
    this.maxChap = initialMeta?.maxChap ?? "";
  }

  async updateMinChap(value: string): Promise<void> {
    this.minChap = value;
    this.reloadForm();
  }

  async updateMaxChap(value: string): Promise<void> {
    this.maxChap = value;
    this.reloadForm();
  }

  getSearchQueryMetadata(): JSONObject {
    return {
      searchMeta: {
        minChap: this.minChap,
        maxChap: this.maxChap,
      } satisfies ComixSearchMeta,
    };
  }

  override getSections() {
    return [
      Section("filters", [
        InputRow("min_chap", {
          title: "Minimum Chapter Length",
          value: this.minChap,
          onValueChange: Application.Selector(
            this as ComixSearchForm,
            "updateMinChap",
          ),
        }),
        InputRow("max_chap", {
          title: "Maximum Chapter Length",
          value: this.maxChap,
          onValueChange: Application.Selector(
            this as ComixSearchForm,
            "updateMaxChap",
          ),
        }),
      ]),
    ];
  }
}
