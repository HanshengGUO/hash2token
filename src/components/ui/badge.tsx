import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary/12 text-primary dark:bg-primary/20 dark:text-blue-300",
        secondary:
          "border-border bg-secondary text-secondary-foreground",
        success:
          "border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        destructive:
          "border-rose-500/25 bg-rose-500/12 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        warning:
          "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        indigo:
          "border-indigo-500/25 bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
        outline: "border-border text-muted-foreground bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
