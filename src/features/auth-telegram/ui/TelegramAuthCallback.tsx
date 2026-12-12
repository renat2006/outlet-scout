"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/shared/i18n";
import { ButtonLink, RefreshCw, TriangleAlert } from "@/shared/ui";
import { decodeTelegramAuthResult } from "../lib/decode-auth-result";
import { sanitizeNextPath } from "../lib/safe-next-path";

type CallbackState = "verifying" | "missing" | "failed" | "expired" | "blocked";

export function TelegramAuthCallback() {
  const t = useTranslations("authCallback");
  const locale = useLocale();
  const router = useRouter();
  const baseLocalePath = locale === "id" ? "/id" : locale === "ru" ? "/ru" : "/en";
  const [state, setState] = useState<CallbackState>("verifying");
  const [retryHref, setRetryHref] = useState(baseLocalePath);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const searchParams = new URLSearchParams(window.location.search);
    const safeNext = sanitizeNextPath(searchParams.get("next"));
    if (safeNext) {
      setRetryHref(`${baseLocalePath}?next=${encodeURIComponent(safeNext.fullPath)}`);
    }

    const fragment = window.location.hash;
    if (fragment) {
      // Remove signed payload from browser history before submitting.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    if (!fragment?.includes("tgAuthResult=")) {
      setState("missing");
      return;
    }

    const payload = decodeTelegramAuthResult(fragment);
    if (!payload) {
      setState("failed");
      return;
    }

    let cancelled = false;

    void fetch("/api/auth/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        if (cancelled) return;
        if (response.ok) {
          router.replace(safeNext ? safeNext.routerPath : "/app");
          router.refresh();
          return;
        }
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setState(
          data?.error === "blocked" ? "blocked" : data?.error === "expired" ? "expired" : "failed",
        );
      })
      .catch(() => {
        if (!cancelled) {
          setState("failed");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [baseLocalePath, router]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col items-center justify-center px-5 py-12 text-center">
      {state === "verifying" ? (
        <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
          <RefreshCw className="size-7 animate-spin text-accent" aria-hidden="true" />
          <h1 className="text-[20px] leading-7 font-semibold text-ink">{t("verifying")}</h1>
        </div>
      ) : (
        <div className="flex w-full flex-col items-center gap-4" role="alert">
          <TriangleAlert className="size-8 text-danger" aria-hidden="true" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[20px] leading-7 font-semibold text-ink">
              {state === "blocked"
                ? t("blocked")
                : state === "expired"
                  ? t("expired")
                  : state === "missing"
                    ? t("missing")
                    : t("failed")}
            </h1>
            <p className="text-sm leading-5 text-ink-secondary">{t("helpHint")}</p>
          </div>
          <ButtonLink href={retryHref} variant="primary" size="mobile" fullWidth>
            {t("retry")}
          </ButtonLink>
        </div>
      )}
    </main>
  );
}
