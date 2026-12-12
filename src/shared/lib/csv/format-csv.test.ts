import { describe, expect, it } from "vitest";
import { escapeCsvCell, formatCsvDocument } from "./format-csv";

describe("formatCsvDocument", () => {
  it("neutralizes spreadsheet formula triggers while preserving numeric values", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell(" +62812345")).toBe("' +62812345");
    expect(escapeCsvCell("-6.166277")).toBe("'-6.166277");
    expect(escapeCsvCell(-6.166277)).toBe("-6.166277");
  });

  it("prepends UTF-8 BOM and quotes commas, quotes, and newlines per RFC 4180", () => {
    const csv = formatCsvDocument(
      ["store", "notes", "sales"],
      [['Sumber "Roxy"', "Lt. Dasar,\nNo. 86", 120]],
    );
    expect(csv.startsWith("\uFEFFstore,notes,sales\r\n")).toBe(true);
    expect(csv).toContain('"Sumber ""Roxy""","Lt. Dasar,\nNo. 86",120\r\n');
  });
});
