import createMiddleware from "next-intl/middleware";
import { routing } from "./src/shared/i18n";

export const proxy = createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|icons|_next|_vercel|.*\\..*).*)"],
};
