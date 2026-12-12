import { useId } from "react";
import { cn } from "../lib";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string = string> {
  legend: string;
  hideLegend?: boolean;
  name?: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string = string>({
  legend,
  hideLegend = false,
  name,
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  const generatedName = useId();
  const groupName = name ?? generatedName;

  return (
    <fieldset className={cn("flex w-full min-w-0 flex-col gap-1.5 border-0 p-0", className)}>
      <legend
        className={cn(
          hideLegend
            ? "sr-only"
            : "mb-1.5 text-[13px] leading-[18px] font-medium text-ink-secondary",
        )}
      >
        {legend}
      </legend>
      <div className="flex w-full items-center gap-0.5 rounded-[10px] bg-fill p-1">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-[13px] leading-4 transition-colors select-none sm:px-3 sm:text-sm",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-accent",
                checked ? "bg-bg font-medium text-ink shadow-xs" : "text-ink-secondary",
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
