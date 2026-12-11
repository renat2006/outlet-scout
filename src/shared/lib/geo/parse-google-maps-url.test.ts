import { describe, expect, it } from "vitest";
import { parseGoogleMapsCoordinates } from "./parse-google-maps-url";

describe("parseGoogleMapsCoordinates", () => {
  it("prefers !3d/!4d pin coordinates over @ viewport center", () => {
    const url =
      "https://www.google.com/maps/place/Erafone/@-6.19,106.82,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-6.196194!4d106.821816!16s";
    expect(parseGoogleMapsCoordinates(url)).toEqual({ lat: -6.196194, lng: 106.821816 });
  });

  it("parses ?q=, ?ll=, and ?api=1&query= coordinate links", () => {
    expect(parseGoogleMapsCoordinates("https://maps.google.com/?q=-6.2,106.8")).toEqual({
      lat: -6.2,
      lng: 106.8,
    });
    expect(parseGoogleMapsCoordinates("?q=-6.2,106.8")).toEqual({ lat: -6.2, lng: 106.8 });
    expect(
      parseGoogleMapsCoordinates("https://www.google.com/maps/search/?api=1&query=-6.2,106.8"),
    ).toEqual({ lat: -6.2, lng: 106.8 });
    expect(parseGoogleMapsCoordinates("?api=1&query=-6.2,106.8")).toEqual({
      lat: -6.2,
      lng: 106.8,
    });
    expect(parseGoogleMapsCoordinates("https://maps.google.com/?ll=-7.2575,112.7521")).toEqual({
      lat: -7.2575,
      lng: 112.7521,
    });
  });

  it("parses @lat,lng URLs and bare coordinate pairs", () => {
    expect(parseGoogleMapsCoordinates("https://www.google.com/maps/@-7.2575,112.7521,12z")).toEqual(
      { lat: -7.2575, lng: 112.7521 },
    );
    expect(parseGoogleMapsCoordinates("-6.2, 106.8")).toEqual({ lat: -6.2, lng: 106.8 });
  });

  it("returns null for out-of-range coordinates, garbage, and short maps.app.goo.gl links", () => {
    expect(parseGoogleMapsCoordinates("95.1, 106.8")).toBeNull();
    expect(parseGoogleMapsCoordinates("-6.2, 181.0")).toBeNull();
    expect(parseGoogleMapsCoordinates("not a coordinate at all")).toBeNull();
    expect(parseGoogleMapsCoordinates("")).toBeNull();
    expect(parseGoogleMapsCoordinates("https://maps.app.goo.gl/abc123XYZ")).toBeNull();
  });
});
