import { Form, Section, ToggleRow } from "@paperback/types";

const HIDE_LOCKED_KEY = "nuviatoon.hideLocked";

/**
 * Whether chapters that cost coins should be hidden from the chapter list.
 * Mirrors the upstream `pref_hide_locked_chapters` switch (default on).
 */
export function getHideLocked(): boolean {
  const value = Application.getState(HIDE_LOCKED_KEY);
  return typeof value === "boolean" ? value : true;
}

function setHideLocked(value: boolean): void {
  Application.setState(value, HIDE_LOCKED_KEY);
}

export class NuviaToonSettingsForm extends Form {
  private hideLocked: boolean;

  constructor() {
    super();
    this.hideLocked = getHideLocked();
  }

  async updateHideLocked(value: boolean): Promise<void> {
    this.hideLocked = value;
    setHideLocked(value);
    this.reloadForm();
  }

  override getSections() {
    return [
      Section(
        {
          id: "chapters",
          footer:
            "Locked chapters cost coins on the site and cannot be opened " +
            "here. They are shown with a 🔒 prefix unless hidden.",
        },
        [
          ToggleRow("hide_locked", {
            title: "Hide locked chapters",
            value: this.hideLocked,
            onValueChange: Application.Selector<
              NuviaToonSettingsForm,
              (value: boolean) => Promise<void>
            >(this, "updateHideLocked"),
          }),
        ],
      ),
    ];
  }
}
