"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ReviewStatus } from "@/entities/visit";
import { Button } from "@/shared/ui";
import { type ReviewActionResult, setVisitReviewStatus } from "../api/actions";

interface ReviewStatusControlProps {
  visitId: string;
  currentStatus: ReviewStatus;
}

const STATUSES: readonly ReviewStatus[] = ["new", "verified", "flagged"];

export function ReviewStatusControl({ visitId, currentStatus }: ReviewStatusControlProps) {
  const t = useTranslations("admin.visits.review");
  const [state, formAction, isPending] = useActionState<ReviewActionResult, FormData>(
    async (_prev, formData) => setVisitReviewStatus(formData),
    { ok: true, visitId, status: currentStatus },
  );

  const activeStatus =
    state.ok && state.visitId === visitId && state.status ? state.status : currentStatus;

  return (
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
            disabled={isPending}
          >
            {t(status)}
          </Button>
        );
      })}
    </form>
  );
}
