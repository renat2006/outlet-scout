import { describe, expect, it } from "vitest";
import { parseAdminTelegramIds } from "./parse-admin-ids";

describe("parseAdminTelegramIds", () => {
  it("parses comma-separated numeric Telegram IDs and ignores invalid entries", () => {
    const ids = parseAdminTelegramIds(" 1001, 2002 , not-an-id, , 3003 ");
    expect([...ids]).toEqual(["1001", "2002", "3003"]);
    expect(parseAdminTelegramIds(undefined).size).toBe(0);
    expect(parseAdminTelegramIds("").size).toBe(0);
  });
});
