import { NextResponse } from "next/server";
import { z } from "zod";
import { providerCategorySchema, upsertCatalogBrand, upsertCatalogProvider } from "@/entities/geo";
import { getCurrentSession } from "@/entities/session";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

const bodySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("brand"),
    name: z.string().trim().min(2).max(60),
  }),
  z.object({
    kind: z.literal("provider"),
    countryId: z.string().uuid(),
    name: z.string().trim().min(2).max(80),
    type: providerCategorySchema.optional(),
  }),
]);

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400, headers: HEADERS });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400, headers: HEADERS });
  }

  if (parsed.data.kind === "brand") {
    const brand = await upsertCatalogBrand(parsed.data.name);
    if (!brand) {
      return NextResponse.json({ error: "invalid_name" }, { status: 400, headers: HEADERS });
    }
    return NextResponse.json({ ok: true, brand }, { status: 201, headers: HEADERS });
  }

  const provider = await upsertCatalogProvider({
    countryId: parsed.data.countryId,
    name: parsed.data.name,
    type: parsed.data.type,
  });
  if (!provider) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400, headers: HEADERS });
  }
  return NextResponse.json({ ok: true, provider }, { status: 201, headers: HEADERS });
}
