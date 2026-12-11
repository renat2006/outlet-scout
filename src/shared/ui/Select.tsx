import { type ReactNode, type SelectHTMLAttributes, useId } from "react";
import { cn } from "../lib";
import { ChevronDown } from "./icons";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label: string;
  options: readonly SelectOption[];
  leadingIcon?: ReactNode;
  hideLabel?: boolean;
  error?: string;
}

export function Select({
  label,
  options,
  leadingIcon,
  hideLabel = false,
  error,
  id,
  className,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      <label
        htmlFor={selectId}
        className={cn(
          hideLabel ? "sr-only" : "text-[13px] leading-[18px] font-medium text-ink-secondary",
        )}
      >
        {label}
      </label>
      <div className="relative flex w-full items-center">
        {leadingIcon ? (
          <span
            className="pointer-events-none absolute left-4 flex items-center text-ink-secondary"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        ) : null}
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={cn(
            "min-h-[52px] w-full min-w-0 cursor-pointer appearance-none rounded-[var(--radius-mobile-btn)] bg-bg-grouped pr-11 text-base font-medium text-ink",
            leadingIcon ? "pl-11" : "pl-4",
            "border-2 border-transparent transition-colors focus:border-accent focus:outline-none",
            error && "border-danger focus:border-danger",
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-4 size-5 text-ink-secondary"
          aria-hidden="true"
        />
      </div>
      {error ? <p className="text-[13px] leading-[18px] text-danger">{error}</p> : null}
    </div>
  );
}
