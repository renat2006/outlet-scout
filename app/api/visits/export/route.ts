import { NextResponse } from "next/server";
import { localizedName } from "@/entities/geo";
import { getCurrentSession } from "@/entities/session";
import { adminVisitFiltersSchema, listAdminVisitsForExport } from "@/entities/visit";
import { formatCsvDocument, formatMarketDateTime } from "@/shared/lib";

export const dynamic = "force-dynamic";

const CSV_HEADERS = [
  "visit_id",
  "submitted_at_market",
  "recorded_at_device",
  "timezone",
  "country_iso",
  "city",
  "store_name",
  "mall_name",
  "floor",
  "unit_no",
  "lat",
  "lng",
  "agent_name",
  "agent_username",
  "is_multibrand",
  "brands",
  "custom_brands",
  "sales_total_monthly",
  "sales_installment_monthly",
  "installment_share_pct",
  "installment_status",
  "sales_source",
  "installment_providers",
  "custom_providers",
  "gps_status",
  "distance_m",
  "review_status",
  "photo_count",
  "has_audio",
  "audio_consent",
  "notes",
] as const;

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (session.user.role !== "admin") {
    return NextResponse.json(
      { error: "forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const url = new URL(request.url);
  const rawParams: Record<string, string> = {};
  for (const [key, value] of url.searchParams.entries()) {
    if (!(key in rawParams)) {
      rawParams[key] = value;
    }
  }
  const locale = rawParams.locale === "id" || rawParams.locale === "ru" ? rawParams.locale : "en";
  const filters = adminVisitFiltersSchema.parse(rawParams);
  const rows = await listAdminVisitsForExport(filters);

  const csvRows = rows.map((row) => {
    const sharePct =
      row.salesTotal > 0 ? Math.round((row.salesInstallment / row.salesTotal) * 100) : null;
    return [
      row.id,
      formatMarketDateTime(row.createdAt, locale, row.countryTimezone, { includeYear: true }),
      formatMarketDateTime(row.clientCreatedAt, locale, row.countryTimezone, { includeYear: true }),
      row.countryTimezone,
      row.countryIso,
      localizedName(row.cityName, locale),
      row.outletName,
      row.mallName ?? "",
      row.floor ?? "",
      row.unitNo ?? "",
      Number(row.lat.toFixed(6)),
      Number(row.lng.toFixed(6)),
      row.agentName,
      row.agentUsername ? `@${row.agentUsername}` : "",
      row.isMultibrand,
      row.brandNames.join("; "),
      row.customBrandsText ?? "",
      row.salesTotal,
      row.salesInstallment,
      sharePct,
      row.installmentStatus,
      row.salesSource,
      row.providerNames.join("; "),
      row.customProvidersText ?? "",
      row.gpsStatus,
      row.distanceM,
      row.reviewStatus,
      row.photoCount,
      row.hasAudio,
      row.audioConsent,
      row.notes ?? "",
    ];
  });

  const body = formatCsvDocument(CSV_HEADERS, csvRows);
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="outlet-scout-visits-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
