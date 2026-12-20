"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useTransition } from "react";
import type { ReviewStatus } from "@/entities/visit";
import { Button, Check, ChevronRight } from "@/shared/ui";
import { type ReviewActionResult, setVisitReviewStatus } from "../api/actions";

interface ReviewStatusControlProps {
  visitId: string;
  currentStatus: ReviewStatus;
  nextHref?: string;
}

const STATUSES: readonly ReviewStatus[] = ["new", "verified", "flagged"];

export function ReviewStatusControl({
  visitId,
  currentStatus,
  nextHref,
}: ReviewStatusControlProps) {
  const t = useTranslations("admin.visits.review");
  const router = useRouter();
  const [isNextPending, startNextTransition] = useTransition();
  const [state, formAction, isPending] = useActionState<ReviewActionResult, FormData>(
    async (_prev, formData) => setVisitReviewStatus(formData),
    { ok: true, visitId, status: currentStatus },
  );

  const activeStatus =
    state.ok && state.visitId === visitId && state.status ? state.status : currentStatus;
  const busy = isPending || isNextPending;

  const handleVerifyAndNext = () => {
    if (!nextHref || busy) return;
    startNextTransition(async () => {
      const fd = new FormData();
      fd.set("visitId", visitId);
      fd.set("status", "verified");
      const res = await setVisitReviewStatus(fd);
      if (res.ok) {
        router.push(nextHref, { scroll: false });
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {nextHref && activeStatus !== "verified" ? (
        <Button
          type="button"
          variant="primary"
          size="desktop"
          fullWidth
          loading={isNextPending}
          disabled={busy}
          icon={<Check className="size-4 shrink-0" aria-hidden="true" />}
          onClick={handleVerifyAndNext}
        >
          <span>{t("verifyAndNext")}</span>
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        </Button>
      ) : null}

      <form action={formAction} className="flex flex-wrap gap-2">
        <input type="hidden" name="visitId" value={visitId} />
        {STATUSES.map((status) => {
          const pressed = activeStatus === status;
          return (
            <Button
              key={status}
              type="submit"
              name="status"
              value={status}
              size="desktop"
              variant={pressed ? "primary" : "secondary"}
              aria-pressed={pressed}
              disabled={busy}
            >
              {t(status)}
            </Button>
          );
        })}
      </form>
    </div>
  );
}
