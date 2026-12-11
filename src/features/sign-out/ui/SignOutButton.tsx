import { Button, LogOut } from "@/shared/ui";

interface SignOutButtonProps {
  locale: string;
  label: string;
}

export function SignOutButton({ locale, label }: SignOutButtonProps) {
  return (
    <form method="post" action="/api/auth/logout" className="w-full">
      <input type="hidden" name="locale" value={locale} />
      <Button
        type="submit"
        variant="secondary"
        size="mobile"
        fullWidth
        icon={<LogOut className="size-5 shrink-0" aria-hidden="true" />}
      >
        {label}
      </Button>
    </form>
  );
}
