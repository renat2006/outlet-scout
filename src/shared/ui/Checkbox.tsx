import { type InputHTMLAttributes, useId } from "react";
import { cn } from "../lib";
import { Check } from "./icons";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export function Checkbox({ label, id, className, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "inline-flex min-h-[44px] cursor-pointer items-center gap-3 select-none",
        className,
      )}
    >
      <span className="relative inline-flex size-[22px] shrink-0 items-center justify-center">
        <input id={inputId} type="checkbox" className="peer sr-only" {...props} />
        <span className="size-[22px] rounded-md border-[1.5px] border-ink-tertiary bg-bg transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
        <Check
          className="pointer-events-none absolute size-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </span>
      <span className="text-base leading-6 font-medium text-ink">{label}</span>
    </label>
  );
}
