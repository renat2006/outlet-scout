import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib";
import { RefreshCw } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "mobile" | "desktop";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-pressed active:bg-accent-pressed disabled:bg-fill disabled:text-ink-secondary",
  secondary: "bg-fill text-ink hover:bg-hairline active:bg-hairline disabled:text-ink-tertiary",
  ghost:
    "bg-transparent text-accent hover:bg-accent-soft active:bg-accent-soft disabled:text-ink-tertiary",
  destructive: "bg-danger text-white hover:opacity-90 active:opacity-85 disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  mobile: "min-h-[52px] min-w-[52px] rounded-[var(--radius-mobile-btn)] px-5 text-base",
  desktop: "min-h-[44px] min-w-[44px] rounded-[var(--radius-desktop-control)] px-4 text-sm",
};

export function Button({
  variant = "primary",
  size = "mobile",
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-colors select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {loading ? <RefreshCw className="size-5 shrink-0 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
