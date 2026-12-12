"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/entities/session";
import { reviewStatusSchema } from "@/entities/visit";
import { getDb, visits } from "@/shared/db";

const reviewPayloadSchema = z.object({
  visitId: z.string().uuid(),
  status: reviewStatusSchema,
});

export interface ReviewActionResult {
  ok: boolean;
  visitId?: string;
  status?: "new" | "verified" | "flagged";
}

export async function setVisitReviewStatus(formData: FormData): Promise<ReviewActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false };
  }

  const parsed = reviewPayloadSchema.safeParse({
    visitId: formData.get("visitId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { ok: false };
  }

  const [updated] = await getDb()
    .update(visits)
    .set({ reviewStatus: parsed.data.status })
    .where(eq(visits.id, parsed.data.visitId))
    .returning({ reviewStatus: visits.reviewStatus });

  if (!updated) {
    return { ok: false };
  }

  revalidatePath("/[locale]/admin/visits", "page");
  return { ok: true, visitId: parsed.data.visitId, status: updated.reviewStatus };
}
