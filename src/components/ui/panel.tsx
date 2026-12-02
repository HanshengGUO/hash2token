import * as React from "react";
import { cn } from "@/lib/utils";

/** Outer surface for a page section: 12px radius, hairline border, faint lift in light mode. */
export function Frame({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-frame",
        className
      )}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  description,
  meta,
}: {
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl space-y-1.5">
        <h1 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground">
          {title}
        </h1>
        {description && (
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {meta && <div className="shrink-0 text-[13px] text-muted-foreground">{meta}</div>}
    </div>
  );
}

export function PanelHeader({
  title,
  description,
  actions,
  className,
  as: Heading = "h2",
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 py-4", className)}>
      <div className="min-w-0 space-y-0.5">
        <Heading className="text-[15px] font-semibold leading-6 text-foreground">{title}</Heading>
        {description && (
          <p className="text-[13px] leading-5 text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  sub,
  className,
  valueClassName,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={cn("p-5", className)}>
      <div className="text-[13px] text-muted-foreground">{label}</div>
      <div
        className={cn(
          "num mt-2 text-2xl font-semibold leading-none tracking-[-0.02em] text-foreground",
          valueClassName
        )}
      >
        {value}
        {unit && (
          <span className="ml-0.5 text-sm font-normal tracking-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {sub && <div className="num mt-2 text-[13px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

/** Small status dot; pulses when `live` (pulse is disabled under reduced motion). */
export function StatusDot({
  tone = "success",
  live = false,
  className,
}: {
  tone?: "success" | "warning" | "destructive" | "primary" | "muted";
  live?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block h-1.5 w-1.5 shrink-0 rounded-full",
        tone === "success" && "bg-success",
        tone === "warning" && "bg-warning",
        tone === "destructive" && "bg-destructive",
        tone === "primary" && "bg-primary",
        tone === "muted" && "bg-muted-foreground/60",
        live && "animate-live",
        className
      )}
    />
  );
}
