import { NextResponse } from "next/server";
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from "@/entities/session";
import { signInWithTelegram } from "@/features/auth-telegram";
import { getServerEnv } from "@/shared/config";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store",
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400, headers: HEADERS });
  }

  const userAgent = request.headers.get("user-agent")?.slice(0, 255) ?? null;
  const result = await signInWithTelegram(body, userAgent);

  if (!result.ok) {
    const statusMap = {
      unconfigured: 503,
      invalid: 401,
      expired: 401,
      blocked: 403,
    } as const;
    return NextResponse.json(
      { error: result.code },
      { status: statusMap[result.code], headers: HEADERS },
    );
  }

  const response = NextResponse.json({ ok: true }, { status: 200, headers: HEADERS });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    result.token,
    getSessionCookieOptions(getServerEnv().NEXT_PUBLIC_APP_URL),
  );
  return response;
}
