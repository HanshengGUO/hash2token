"use client";

import React from "react";
import { useExchange } from "@/context/exchange-context";
import { StatusDot } from "@/components/ui/panel";
import { cn, formatPrice } from "@/lib/utils";

const TAG_LABELS: Record<string, string> = {
  CLOB: "CLOB",
  "AUTO-TAKER": "Auto-Taker",
  REDEEM: "Redeem",
  OTC: "OTC",
};

const TAG_TONES: Record<string, "success" | "warning" | "primary" | "muted"> = {
  CLOB: "muted",
  "AUTO-TAKER": "warning",
  REDEEM: "success",
  OTC: "primary",
};

export function OrderBook() {
  const { selectedMarket, orderBook, recentTape, setTicketPrefillPrice } = useExchange();

  const asksDisplay = [...orderBook.asks].reverse();
  const maxAskTotal = orderBook.asks[orderBook.asks.length - 1]?.total ?? 1;
  const maxBidTotal = orderBook.bids[orderBook.bids.length - 1]?.total ?? 1;

  const marketTape = recentTape.slice(0, 7);

  return (
    <div className="flex h-full flex-col divide-y divide-border">
      {/* Unified CLOB depth */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2 px-4 py-3.5">
          <h2 className="text-[15px] font-semibold text-foreground">Order book</h2>
          <span className="num text-[13px] text-muted-foreground">
            Spread {orderBook.spreadBps} bps
          </span>
        </div>

        <div className="grid grid-cols-3 border-y border-border px-4 py-2 text-[13px] text-muted-foreground">
          <span>Price</span>
          <span className="text-right">Size</span>
          <span className="text-right">Supply</span>
        </div>

        {/* Asks, best ask at the bottom next to the mid bar */}
        <div className="divide-y divide-border/40">
          {asksDisplay.map((lvl, idx) => {
            const isBackstop = lvl.source === "CLOUD_BACKSTOP";
            const depthPct = isBackstop
              ? 100
              : Math.min(100, Math.round((lvl.total / (maxAskTotal * 0.48)) * 100));
            return (
              <button
                key={`ask-${idx}`}
                onClick={() => setTicketPrefillPrice(lvl.price)}
                title={
                  isBackstop
                    ? "Cloud Spot Backstop ceiling, unlimited size"
                    : `Prefill a limit order at ${formatPrice(lvl.price)}`
                }
                className={cn(
                  "num relative grid w-full grid-cols-3 items-center px-4 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-muted/70",
                  isBackstop && "bg-warning/[0.07] hover:bg-warning/[0.12]"
                )}
              >
                {!isBackstop && (
                  <div
                    className="pointer-events-none absolute inset-y-0 right-0 bg-destructive/[0.08]"
                    style={{ width: `${depthPct}%` }}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 font-medium",
                    isBackstop ? "text-warning" : "text-destructive"
                  )}
                >
                  {formatPrice(lvl.price)}
                </span>
                <span className="relative z-10 text-right text-foreground">
                  {isBackstop ? "Cap" : lvl.size.toLocaleString()}
                </span>
                <span className="relative z-10 truncate text-right text-muted-foreground">
                  {isBackstop
                    ? "Cloud cap"
                    : lvl.source === "MINER"
                    ? `${lvl.nodeCount} miners`
                    : lvl.source === "VAULT"
                    ? "Vault"
                    : "Maker"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mid-price divider bar */}
        <div className="flex items-center justify-between gap-2 border-y border-border bg-muted/60 px-4 py-2.5">
          <div className="num flex items-baseline gap-1.5">
            <StatusDot tone="success" live className="mb-0.5" />
            <span className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
              {formatPrice(orderBook.midPrice)}
            </span>
            <span className="text-[13px] text-muted-foreground">
              / {selectedMarket.shortUnit}
            </span>
          </div>
          <span className="text-[13px] font-medium text-success">1:1 backed</span>
        </div>

        {/* Bids */}
        <div className="divide-y divide-border/40">
          {orderBook.bids.map((lvl, idx) => {
            const depthPct = Math.min(100, Math.round((lvl.total / maxBidTotal) * 100));
            return (
              <button
                key={`bid-${idx}`}
                onClick={() => setTicketPrefillPrice(lvl.price)}
                title={`Prefill a limit order at ${formatPrice(lvl.price)}`}
                className="num relative grid w-full grid-cols-3 items-center px-4 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-muted/70"
              >
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 bg-success/[0.08]"
                  style={{ width: `${depthPct}%` }}
                />
                <span className="relative z-10 font-medium text-success">
                  {formatPrice(lvl.price)}
                </span>
                <span className="relative z-10 text-right text-foreground">
                  {lvl.size.toLocaleString()}
                </span>
                <span className="relative z-10 text-right text-muted-foreground">
                  {lvl.source === "VAULT" ? "Hedger" : "Maker"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shared orderflow tape */}
      <div>
        <div className="flex items-baseline justify-between gap-2 px-4 py-3">
          <h3 className="text-[14px] font-semibold text-foreground">Recent orderflow</h3>
          <span className="text-[13px] text-muted-foreground">Shared tape</span>
        </div>

        <div className="divide-y divide-border/40">
          {marketTape.map((ev) => (
            <div
              key={ev.id}
              title={`${TAG_LABELS[ev.tag] ?? ev.tag} on ${ev.marketId}`}
              className="num grid grid-cols-[62px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 text-[13px]"
            >
              <span className="font-mono-code text-muted-foreground">{ev.time}</span>
              <span className="flex min-w-0 items-center gap-2">
                <StatusDot tone={TAG_TONES[ev.tag] ?? "muted"} />
                <span className="truncate text-muted-foreground">
                  {TAG_LABELS[ev.tag] ?? ev.tag}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "font-medium",
                    ev.side === "BUY" ? "text-success" : "text-destructive"
                  )}
                >
                  {formatPrice(ev.price)}
                </span>
                <span className="w-10 text-right text-muted-foreground">{ev.size}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
