import { type InputHTMLAttributes, useId } from "react";
import { cn } from "../lib";

export interface NumberFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "inputMode" | "size"> {
  label: string;
  unit?: string;
  helperText?: string;
  error?: string;
}

export function NumberField({
  label,
  unit,
  helperText,
  error,
  id,
  className,
  ...props
}: NumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error || helperText);

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-[13px] leading-[18px] font-medium text-ink-secondary"
      >
        {label}
      </label>
      <div
        className={cn(
          "flex min-h-[52px] w-full min-w-0 items-center gap-2 rounded-[var(--radius-mobile-input)] bg-fill px-4",
          "border-2 border-transparent transition-colors focus-within:border-accent",
          error && "border-danger focus-within:border-danger",
        )}
      >
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            "min-h-[48px] w-full min-w-0 bg-transparent text-[17px] leading-6 font-semibold text-ink placeholder:font-normal placeholder:text-ink-tertiary focus:outline-none",
            className,
          )}
          {...props}
        />
        {unit ? (
          <span className="shrink-0 text-sm text-ink-secondary" aria-hidden="true">
            {unit}
          </span>
        ) : null}
      </div>
      {hasMessage ? (
        <p
          id={messageId}
          className={cn("text-[13px] leading-[18px]", error ? "text-danger" : "text-ink-secondary")}
        >
          {error ?? helperText}
        </p>
      ) : null}
    </div>
  );
}
