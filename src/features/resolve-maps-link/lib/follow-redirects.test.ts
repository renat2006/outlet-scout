import { describe, expect, it } from "vitest";
import { resolveGoogleMapsUrl } from "./follow-redirects";

function redirectResponse(location: string, status = 302): Response {
  return new Response(null, { status, headers: { location } });
}

describe("resolveGoogleMapsUrl", () => {
  it("follows allowlisted redirects and extracts coordinates and place name", async () => {
    const chain: Record<string, Response> = {
      "https://maps.app.goo.gl/short1": redirectResponse("https://goo.gl/maps/hop2"),
      "https://goo.gl/maps/hop2": redirectResponse(
        "https://www.google.com/maps/place/Erafone/@-6.19,106.82,17z/data=!3d-6.196194!4d106.821816",
      ),
    };

    const mockFetch: typeof fetch = async (input) => {
      const key = String(input);
      const res = chain[key];
      if (!res) throw new Error(`Unexpected URL: ${key}`);
      return res;
    };

    const result = await resolveGoogleMapsUrl("https://maps.app.goo.gl/short1", mockFetch);
    expect(result).toEqual({
      ok: true,
      lat: -6.196194,
      lng: 106.821816,
      placeName: "Erafone",
      address: null,
    });
  });

  it("extracts place name, address, and coordinates from multiline mobile Share text", async () => {
    const mockFetch: typeof fetch = async () =>
      redirectResponse(
        "https://www.google.ru/maps/place/ITC+Roxy+Mas/@-6.166277,106.802805,17z/data=!3d-6.166277!4d106.802805",
      );

    const shareText =
      "Sumber Roxy\nITC Roxy Mas, Jl. KH Hasyim Ashari\nhttps://maps.app.goo.gl/roxy123";
    const result = await resolveGoogleMapsUrl(shareText, mockFetch);
    expect(result).toEqual({
      ok: true,
      lat: -6.166277,
      lng: 106.802805,
      placeName: "Sumber Roxy",
      address: "ITC Roxy Mas, Jl. KH Hasyim Ashari",
    });
  });

  it("extracts coordinates from final 200 HTML when URL has none", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        '<html><title>Mall Ambasador - Google Maps</title><meta content="https://maps.google.com/@-6.223657,106.826411,17z"></html>',
        {
          status: 200,
        },
      );

    const result = await resolveGoogleMapsUrl("https://maps.app.goo.gl/htmlonly", mockFetch);
    expect(result).toEqual({
      ok: true,
      lat: -6.223657,
      lng: 106.826411,
      placeName: "Mall Ambasador",
      address: null,
    });
  });

  it("rejects non-https URLs and non-allowlisted hosts mid-chain (SSRF protection)", async () => {
    const neverFetch: typeof fetch = async () => {
      throw new Error("Should not fetch rejected URL");
    };

    expect(await resolveGoogleMapsUrl("http://maps.app.goo.gl/abc", neverFetch)).toEqual({
      ok: false,
      error: "unsupported",
    });
    expect(await resolveGoogleMapsUrl("https://169.254.169.254/latest", neverFetch)).toEqual({
      ok: false,
      error: "unsupported",
    });
    expect(await resolveGoogleMapsUrl("https://maps.app.goo.gl:8443/abc", neverFetch)).toEqual({
      ok: false,
      error: "unsupported",
    });
    expect(await resolveGoogleMapsUrl("https://user@maps.app.goo.gl/abc", neverFetch)).toEqual({
      ok: false,
      error: "unsupported",
    });

    const midChainEvil: typeof fetch = async () =>
      redirectResponse("https://internal.example.com/secret");
    expect(await resolveGoogleMapsUrl("https://maps.app.goo.gl/evil", midChainEvil)).toEqual({
      ok: false,
      error: "unsupported",
    });
  });

  it("stops cleanly when redirect hop limit is exceeded", async () => {
    let count = 0;
    const loopFetch: typeof fetch = async () => {
      count += 1;
      return redirectResponse(`https://maps.app.goo.gl/hop-${count}`);
    };

    const result = await resolveGoogleMapsUrl("https://maps.app.goo.gl/start", loopFetch);
    expect(result).toEqual({ ok: false, error: "unresolved" });
    expect(count).toBe(6);
  });
});
