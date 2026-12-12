import { describe, expect, it } from "vitest";
import { computeResizedDimensions } from "./resize-dimensions";

describe("computeResizedDimensions", () => {
  it("keeps dimensions unchanged when already within maxSide", () => {
    expect(computeResizedDimensions(1200, 900, 1600)).toEqual({ width: 1200, height: 900 });
    expect(computeResizedDimensions(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });

  it("scales landscape and portrait dimensions proportionally to maxSide", () => {
    expect(computeResizedDimensions(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(computeResizedDimensions(2000, 4000, 1600)).toEqual({ width: 800, height: 1600 });
  });
});
