import { createToonzExtension } from "../utils/toonz/template";

export const Toonz = createToonzExtension({
  name: "Toonz",
  baseUrl: "https://toonz.to",
  catalogPath: "comics",
  types: ["manhwa", "manhua", "manga", "western"],
});
