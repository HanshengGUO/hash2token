"use client";

import React from "react";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { useExchange, TOAST_DURATION_MS } from "@/context/exchange-context";
import { cn, shortHash } from "@/lib/utils";

const VARIANT_STYLES = {
  success: { icon: CheckCircle2, iconClass: "text-success", barClass: "bg-success" },
  info: { icon: Info, iconClass: "text-link", barClass: "bg-primary" },
  warning: { icon: AlertTriangle, iconClass: "text-warning", barClass: "bg-warning" },
} as const;

export function ToastStack() {
  const { toasts, dismissToast } = useExchange();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-[368px] max-w-[calc(100vw-2rem)] flex-col-reverse gap-2.5"
    >
      {toasts.map((t) => {
        const styles = VARIANT_STYLES[t.variant];
        const Icon = styles.icon;
        return (
          <div
            key={t.id}
            role="status"
            className="animate-toast-in relative overflow-hidden rounded-lg border border-border bg-popover pb-1 pl-4 pr-3 pt-3.5 text-popover-foreground shadow-popover"
          >
            <div className="flex items-start gap-3 pb-2.5">
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", styles.iconClass)} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold leading-snug text-foreground">
                  {t.title}
                </div>
                <div className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
                  {t.description}
                </div>
                {t.txHash && (
                  <div className="font-mono-code mt-1.5 text-[13px] text-muted-foreground">
                    Base Denim {shortHash(t.txHash)}
                  </div>
                )}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="rounded-md p-1 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div
              className={cn(
                "animate-toast-timer absolute bottom-0 left-0 h-[3px] w-full origin-left",
                styles.barClass
              )}
              style={{ animationDuration: `${TOAST_DURATION_MS}ms` }}
            />
          </div>
        );
      })}
    </div>
  );
}
