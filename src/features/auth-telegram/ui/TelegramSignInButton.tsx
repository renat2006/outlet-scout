import { Button, ButtonLink, Send } from "@/shared/ui";

interface TelegramSignInButtonProps {
  loginUrl: string | null;
  label: string;
  notConfiguredHint: string;
}

export function TelegramSignInButton({
  loginUrl,
  label,
  notConfiguredHint,
}: TelegramSignInButtonProps) {
  if (loginUrl) {
    return (
      <ButtonLink
        href={loginUrl}
        variant="primary"
        size="mobile"
        fullWidth
        icon={<Send className="size-5 shrink-0" aria-hidden="true" />}
      >
        {label}
      </ButtonLink>
    );
  }

  return (
    <>
      <Button
        variant="primary"
        size="mobile"
        fullWidth
        disabled
        icon={<Send className="size-5 shrink-0" aria-hidden="true" />}
        aria-describedby="telegram-not-configured"
      >
        {label}
      </Button>
      <p
        id="telegram-not-configured"
        className="text-center text-[13px] leading-[18px] text-ink-secondary"
      >
        {notConfiguredHint}
      </p>
    </>
  );
}
