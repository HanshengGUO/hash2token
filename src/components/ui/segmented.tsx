"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Classes applied only when this option is selected (e.g. buy green / sell red). */
  activeClassName?: string;
}

interface SegmentedProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  size = "md",
  fullWidth = false,
  className,
  "aria-label": ariaLabel,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "grid-flow-col auto-cols-fr gap-0.5 rounded-md border border-border bg-muted p-0.5",
        fullWidth ? "grid w-full" : "inline-grid",
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onValueChange(option.value)}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap rounded-[5px] px-3 text-[13px] font-medium transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-offset-0",
              size === "sm" ? "h-7" : size === "lg" ? "h-9" : "h-8",
              active
                ? cn(
                    "bg-segment text-foreground shadow-[0_1px_2px_rgba(17,19,24,0.08),0_0_0_1px_rgba(17,19,24,0.04)] dark:shadow-none",
                    option.activeClassName
                  )
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
