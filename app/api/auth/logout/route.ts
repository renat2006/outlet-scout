import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionCookieOptions, revokeSession, SESSION_COOKIE_NAME } from "@/entities/session";
import { getServerEnv } from "@/shared/config";
import { isAppLocale } from "@/shared/i18n";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await revokeSession(token);
  }

  let locale = "en";
  try {
    const formData = await request.formData();
    const submitted = formData.get("locale");
    if (typeof submitted === "string" && isAppLocale(submitted)) {
      locale = submitted;
    }
  } catch {
    // Allow form-less POSTs to default cleanly to /en.
  }

  const response = new NextResponse(null, {
    status: 303,
    headers: {
      Location: `/${locale}`,
      "Cache-Control": "no-store",
    },
  });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(getServerEnv().NEXT_PUBLIC_APP_URL),
    maxAge: 0,
  });
  return response;
}
