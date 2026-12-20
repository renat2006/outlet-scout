import { NextResponse } from "next/server";
import { getCurrentSession } from "@/entities/session";
import { submitVisit, visitSubmissionSchema } from "@/entities/visit";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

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

  const parsed = visitSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (path && !fieldErrors[path]) {
        fieldErrors[path] = issue.message;
      }
    }
    return NextResponse.json(
      { error: "validation_failed", fieldErrors },
      { status: 400, headers: HEADERS },
    );
  }

  const result = await submitVisit(session.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status, headers: HEADERS });
  }

  if (result.duplicate) {
    return NextResponse.json(
      {
        id: result.id,
        outletId: result.outletId,
        mallId: result.mallId,
        duplicate: true,
        gpsStatus: result.gpsStatus,
        distanceM: result.distanceM,
      },
      { status: 200, headers: HEADERS },
    );
  }

  return NextResponse.json(
    {
      id: result.id,
      outletId: result.outletId,
      mallId: result.mallId,
      gpsStatus: result.gpsStatus,
      distanceM: result.distanceM,
    },
    { status: 201, headers: HEADERS },
  );
}
