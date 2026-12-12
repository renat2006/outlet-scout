"use client";

import { useState, useTransition } from "react";
import type { TeamUserRole, TeamUserStatus } from "@/entities/user";
import { useRouter } from "@/shared/i18n";
import { Button } from "@/shared/ui";
import { setTeamUserRole, setTeamUserStatus } from "../api/actions";

interface TeamMemberActionsProps {
  memberId: string;
  role: TeamUserRole;
  status: TeamUserStatus;
  isCurrentUser: boolean;
  isBootstrapAdmin: boolean;
  labels: {
    you: string;
    ownerProtected: string;
    makeAdmin: string;
    makeAgent: string;
    block: string;
    confirmBlock: string;
    cancel: string;
    unblock: string;
    actionFailed: string;
  };
}

export function TeamMemberActions({
  memberId,
  role,
  status,
  isCurrentUser,
  isBootstrapAdmin,
  labels,
}: TeamMemberActionsProps) {
  const router = useRouter();
  const [confirmingBlock, setConfirmingBlock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (isCurrentUser) {
    return <span className="text-xs font-medium text-ink-secondary">{labels.you}</span>;
  }

  if (isBootstrapAdmin && role === "admin" && status === "active") {
    return <span className="text-xs font-medium text-ink-secondary">{labels.ownerProtected}</span>;
  }

  const handleToggleRole = () => {
    const nextRole: TeamUserRole = role === "admin" ? "agent" : "admin";
    setError(null);
    startTransition(async () => {
      const result = await setTeamUserRole(memberId, nextRole);
      if (!result.ok) {
        setError(labels.actionFailed);
        return;
      }
      router.refresh();
    });
  };

  const handleSetStatus = (nextStatus: TeamUserStatus) => {
    setError(null);
    startTransition(async () => {
      const result = await setTeamUserStatus(memberId, nextStatus);
      if (!result.ok) {
        setError(labels.actionFailed);
        return;
      }
      setConfirmingBlock(false);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex flex-wrap items-center gap-1.5">
        {!isBootstrapAdmin ? (
          <Button
            type="button"
            variant="secondary"
            size="desktop"
            disabled={isPending}
            onClick={handleToggleRole}
          >
            {role === "admin" ? labels.makeAgent : labels.makeAdmin}
          </Button>
        ) : null}

        {status === "blocked" ? (
          <Button
            type="button"
            variant="secondary"
            size="desktop"
            loading={isPending}
            onClick={() => handleSetStatus("active")}
          >
            {labels.unblock}
          </Button>
        ) : confirmingBlock ? (
          <span className="inline-flex items-center gap-1.5">
            <Button
              type="button"
              variant="destructive"
              size="desktop"
              loading={isPending}
              onClick={() => handleSetStatus("blocked")}
            >
              {labels.confirmBlock}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="desktop"
              disabled={isPending}
              onClick={() => setConfirmingBlock(false)}
            >
              {labels.cancel}
            </Button>
          </span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="desktop"
            disabled={isPending}
            onClick={() => setConfirmingBlock(true)}
            className="text-ink-secondary hover:text-danger"
          >
            {labels.block}
          </Button>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
