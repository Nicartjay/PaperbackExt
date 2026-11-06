import { Form, Section, ToggleRow } from "@paperback/types";

const HIDE_PAID_KEY = "evascans.hidePaidChapters";

/**
 * Whether coin-locked chapters should be hidden. Mirrors the upstream
 * `MangaThemesiaPaidChapterHelper` toggle added in #20045. Defaults to ON,
 * since paid chapters cannot be opened without coins on the site.
 */
export function getHidePaidChapters(): boolean {
  const value = Application.getState(HIDE_PAID_KEY);
  return typeof value === "boolean" ? value : true;
}

function setHidePaidChapters(value: boolean): void {
  Application.setState(value, HIDE_PAID_KEY);
}

export class EvaScansSettingsForm extends Form {
  private hidePaid: boolean;

  constructor() {
    super();
    this.hidePaid = getHidePaidChapters();
  }

  async updateHidePaid(value: boolean): Promise<void> {
    this.hidePaid = value;
    setHidePaidChapters(value);
    this.reloadForm();
  }

  override getSections() {
    return [
      Section(
        {
          id: "chapters",
          footer:
            "Premium chapters cost coins on the site and cannot be opened " +
            "here. They are shown with a 🔒 prefix when this is off.",
        },
        [
          ToggleRow("hide_paid", {
            title: "Hide premium chapters",
            value: this.hidePaid,
            onValueChange: Application.Selector<
              EvaScansSettingsForm,
              (value: boolean) => Promise<void>
            >(this, "updateHidePaid"),
          }),
        ],
      ),
    ];
  }
}
