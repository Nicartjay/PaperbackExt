import { Form, Section, ToggleRow } from "@paperback/types";

const HIDE_LOCKED_KEY = "sacachispa.hideLocked";

/**
 * Upstream `hide_patreon_chapters` (default on). Patreon-exclusive chapters
 * answer 403 until they become free, so listing them gives dead entries.
 */
export function getHideLocked(): boolean {
  const value = Application.getState(HIDE_LOCKED_KEY);
  return typeof value === "boolean" ? value : true;
}

export class SacachispaSettingsForm extends Form {
  private hideLocked = getHideLocked();

  async updateHideLocked(value: boolean): Promise<void> {
    this.hideLocked = value;
    Application.setState(value, HIDE_LOCKED_KEY);
    this.reloadForm();
  }

  override getSections() {
    return [
      Section(
        {
          id: "chapters",
          footer:
            "Patreon-exclusive chapters cannot be read until they are " +
            "released for free. They are shown with a 🔒 prefix when this is off.",
        },
        [
          ToggleRow("hide_locked", {
            title: "Hide Patreon-exclusive chapters",
            value: this.hideLocked,
            onValueChange: Application.Selector<
              SacachispaSettingsForm,
              (value: boolean) => Promise<void>
            >(this, "updateHideLocked"),
          }),
        ],
      ),
    ];
  }
}
