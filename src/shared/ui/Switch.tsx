"use client";

import { type ChangeEvent, type InputHTMLAttributes, useId, useState } from "react";
import { cn } from "../lib";

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  label: string;
  description?: string;
}

export function Switch({
  label,
  description,
  id,
  checked,
  defaultChecked,
  onChange,
  className,
  ...props
}: SwitchProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [internalChecked, setInternalChecked] = useState(Boolean(defaultChecked));
  const isControlled = checked !== undefined;
  const currentChecked = isControlled ? Boolean(checked) : internalChecked;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) {
      setInternalChecked(event.target.checked);
    }
    onChange?.(event);
  };

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 py-1 select-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
        className,
      )}
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-base leading-6 font-medium text-ink">{label}</span>
        {description ? (
          <span className="text-[13px] leading-[18px] text-ink-secondary">{description}</span>
        ) : null}
      </span>
      <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
        <input
          id={inputId}
          type="checkbox"
          role="switch"
          aria-checked={currentChecked}
          checked={currentChecked}
          onChange={handleChange}
          className="peer sr-only"
          {...props}
        />
        <span className="h-7 w-12 rounded-full border border-ink-tertiary bg-fill transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
        <span className="pointer-events-none absolute left-0.5 size-6 rounded-full bg-bg shadow-xs transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
