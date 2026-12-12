"use client";

import { clearClientDraftStorage } from "@/shared/lib";
import { Button, type ButtonSize, LogOut } from "@/shared/ui";

interface SignOutButtonProps {
  locale: string;
  label: string;
  size?: ButtonSize;
}

export function SignOutButton({ locale, label, size = "mobile" }: SignOutButtonProps) {
  return (
    <form
      method="post"
      action="/api/auth/logout"
      onSubmit={() => clearClientDraftStorage()}
      className="w-full"
    >
      <input type="hidden" name="locale" value={locale} />
      <Button
        type="submit"
        variant="secondary"
        size={size}
        fullWidth
        icon={<LogOut className="size-5 shrink-0" aria-hidden="true" />}
      >
        {label}
      </Button>
    </form>
  );
}
