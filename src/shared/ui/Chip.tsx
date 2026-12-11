import { type InputHTMLAttributes, useId } from "react";
import { cn } from "../lib";
import { Check } from "./icons";

export interface ChipProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export function Chip({ label, id, className, ...props }: ChipProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-fill px-4 text-[15px] leading-5 font-medium text-ink transition-colors select-none",
        "has-[:checked]:bg-accent-soft has-[:checked]:text-accent",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
        className,
      )}
    >
      <input id={inputId} type="checkbox" className="peer sr-only" {...props} />
      <Check className="hidden size-4 shrink-0 peer-checked:block" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}
