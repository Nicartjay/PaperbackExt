import { Form, Section, ToggleRow } from "@paperback/types";

const SHOW_LOCKED_KEY = "renascans.showLocked";

/**
 * Upstream `pref_show_locked_chapters`. Defaults to OFF: coin chapters can only
 * be read after unlocking them on the site, so listing them gives dead entries.
 */
export function getShowLocked(): boolean {
  const value = Application.getState(SHOW_LOCKED_KEY);
  return typeof value === "boolean" ? value : false;
}

export class RenascansSettingsForm extends Form {
  private showLocked = getShowLocked();

  async updateShowLocked(value: boolean): Promise<void> {
    this.showLocked = value;
    Application.setState(value, SHOW_LOCKED_KEY);
    this.reloadForm();
  }

  override getSections() {
    return [
      Section(
        {
          id: "chapters",
          footer:
            "Locked chapters are coin chapters that can only be read after " +
            "unlocking them on the site. They are shown with a 🔒 prefix.",
        },
        [
          ToggleRow("show_locked", {
            title: "Show locked chapters",
            value: this.showLocked,
            onValueChange: Application.Selector<
              RenascansSettingsForm,
              (value: boolean) => Promise<void>
            >(this, "updateShowLocked"),
          }),
        ],
      ),
    ];
  }
}
