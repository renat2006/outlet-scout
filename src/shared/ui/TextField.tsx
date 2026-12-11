import { type InputHTMLAttributes, useId } from "react";
import { cn } from "../lib";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  helperText?: string;
  error?: string;
}

export function TextField({ label, helperText, error, id, className, ...props }: TextFieldProps) {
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
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        className={cn(
          "min-h-[52px] w-full min-w-0 rounded-[var(--radius-mobile-input)] bg-fill px-4 text-base text-ink placeholder:text-ink-tertiary",
          "border-2 border-transparent transition-colors",
          "focus:border-accent focus:outline-none",
          error && "border-danger focus:border-danger",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      />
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
