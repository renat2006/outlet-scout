import { describe, expect, it } from "vitest";
import { classifyGpsStatus } from "./gps";

describe("classifyGpsStatus", () => {
  it("returns none when distance is missing", () => {
    expect(classifyGpsStatus(null, null)).toBe("none");
    expect(classifyGpsStatus(null, 20)).toBe("none");
  });

  it("returns weak when GPS accuracy exceeds 150m near the store, and far when kilometers away", () => {
    expect(classifyGpsStatus(25, 151)).toBe("weak");
    expect(classifyGpsStatus(400, 220)).toBe("weak");
    expect(classifyGpsStatus(4500, 220)).toBe("far");
  });

  it("classifies near (<= 150m) vs far (> 150m) when accuracy is acceptable", () => {
    expect(classifyGpsStatus(0, 12)).toBe("near");
    expect(classifyGpsStatus(150, 150)).toBe("near");
    expect(classifyGpsStatus(150, null)).toBe("near");
    expect(classifyGpsStatus(151, 25)).toBe("far");
  });
});
