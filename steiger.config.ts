import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Early scaffold has single-reference slices and shared UI primitives built ahead of features.
    rules: {
      "fsd/insignificant-slice": "off",
    },
  },
]);
