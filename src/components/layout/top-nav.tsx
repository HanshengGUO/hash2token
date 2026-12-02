"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, ArrowRight } from "lucide-react";
import { AppTab, useExchange } from "@/context/exchange-context";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn, formatUsd } from "@/lib/utils";

const NAV_ITEMS: { id: AppTab; label: string; short: string }[] = [
  { id: "exchange", label: "Exchange", short: "Exchange" },
  { id: "fast-lanes", label: "Direct API & OTC", short: "API & OTC" },
  { id: "mining", label: "Useful mining", short: "Mining" },
  { id: "portfolio", label: "Portfolio", short: "Portfolio" },
];

const WALKTHROUGH_STEPS: {
  title: string;
  body: string;
  tab: AppTab;
  cta: string;
}[] = [
  {
    title: "Unified Trade-or-Deliver CLOB",
    body: "Buy standardized receipts for late-2026 open-weight models or physical GPUs in Hold receipt mode. Resell them back onto the same order book for USDC with zero GPU waste, or redeem them to burn and stream verified tokens.",
    tab: "exchange",
    cta: "Open exchange",
  },
  {
    title: "Direct Auto-Taker API (x402) and OTC desk",
    body: "Non-traders skip the order book entirely. Run a prompt through Auto-Taker for an atomic sub-50ms CLOB sweep settled in Base USDC, or price a zero-slippage institutional block with B20 KYC controls.",
    tab: "fast-lanes",
    cta: "Open fast lanes",
  },
  {
    title: "Useful GPU mining and Managed Vaults",
    body: "Model A100, H100, and H200 unit economics from Hashprice to Tokenrate, compare yield against raw cloud rentals, and deploy a simulated vLLM node directly onto the live order book.",
    tab: "mining",
    cta: "Open mining",
  },
];

export function TopNav() {
  const { activeTab, setActiveTab, baseBlock, usdcBalance, holdings } = useExchange();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const receiptCount = holdings.length;

  const go = (tab: AppTab) => {
    setActiveTab(tab);
    setGuideOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: wordmark + primary navigation */}
        <div className="flex h-full min-w-0 items-center gap-8">
          <button
            onClick={() => setActiveTab("exchange")}
            className="flex shrink-0 items-center gap-2.5 rounded-md text-left"
            aria-label="Hash2Token home"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" aria-hidden>
                <path
                  d="M5 7h6M5 12h14M13 17h6M8 4v16M16 4v16"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
              Hash2Token
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden h-full items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative -mb-px inline-flex h-full items-center gap-1.5 whitespace-nowrap border-b-2 text-sm font-medium transition-colors duration-150",
                    active
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{item.label}</span>
                  {item.id === "portfolio" && receiptCount > 0 && (
                    <span className="num text-[13px] text-muted-foreground">
                      ({receiptCount})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: network status, walkthrough, balance, theme toggle */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <div className="num hidden items-center gap-2 whitespace-nowrap text-[13px] text-muted-foreground xl:flex">
            <StatusDot tone="success" live />
            <span>Base Denim</span>
            <span className="text-border">/</span>
            <span className="font-medium text-foreground">#{baseBlock.toLocaleString()}</span>
          </div>

          <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
            <DialogTrigger asChild>
              <button className="hidden text-[13px] font-medium text-link hover:underline sm:inline-flex">
                Walkthrough
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Hash2Token interactive walkthrough</DialogTitle>
                <DialogDescription>
                  One Base Denim exchange unifying tradable compute receipts, direct x402
                  API delivery, institutional OTC blocks, and Useful GPU Mining.
                </DialogDescription>
              </DialogHeader>

              <ol className="divide-y divide-border border-y border-border">
                {WALKTHROUGH_STEPS.map((step, i) => (
                  <li key={step.tab} className="flex items-start justify-between gap-4 py-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-semibold text-accent-foreground">
                        {i + 1}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-semibold text-foreground">{step.title}</div>
                        <p className="text-[13px] leading-relaxed text-muted-foreground">
                          {step.body}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="mt-0.5 shrink-0" onClick={() => go(step.tab)}>
                      {step.cta}
                    </Button>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                <span>Demo wallet funded with $25,000 Base USDC and sample receipts.</span>
                <button
                  onClick={() => go("portfolio")}
                  className="inline-flex items-center gap-1 font-medium text-link hover:underline"
                >
                  <span>Inspect portfolio</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </DialogContent>
          </Dialog>

          <div className="hidden h-4 w-px bg-border sm:block" />

          <button
            onClick={() => setActiveTab("portfolio")}
            className="-mx-1.5 flex items-baseline gap-1.5 rounded-md px-1.5 py-1 text-right transition-colors duration-150 hover:bg-muted"
            title="View Base USDC wallet and compute receipts"
          >
            <span className="num text-[13px] font-semibold text-foreground">
              {formatUsd(usdcBalance, 2)}
            </span>
            <span className="text-[13px] text-muted-foreground">USDC</span>
          </button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle light and dark theme"
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            {mounted ? (
              resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )
            ) : (
              <Sun className="h-4 w-4 opacity-50" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile navigation rail */}
      <nav
        aria-label="Mobile navigation"
        className="no-scrollbar flex items-center gap-6 overflow-x-auto border-t border-border bg-card px-4 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 py-2.5 text-[13px] font-medium transition-colors duration-150",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground"
              )}
            >
              {item.short}
              {item.id === "portfolio" && receiptCount > 0 && (
                <span className="num ml-1 text-muted-foreground">({receiptCount})</span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
