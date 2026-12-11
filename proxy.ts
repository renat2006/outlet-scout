import createMiddleware from "next-intl/middleware";
import { routing } from "./src/shared/i18n";

export const proxy = createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
