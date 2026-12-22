import { createToonzExtension } from "../utils/toonz/template";

export const Toonx = createToonzExtension({
  name: "Toonx",
  baseUrl: "https://toonx.to",
  catalogPath: "comics",
  types: ["comic", "adult"],
});
