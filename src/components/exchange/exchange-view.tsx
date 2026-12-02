"use client";

import React from "react";
import { Inbox, X } from "lucide-react";
import { useExchange } from "@/context/exchange-context";
import { MARKETS, MarketSpec, TENORS, TENOR_LABEL, getEffectivePrice, getTickSize } from "@/lib/markets";
import { PriceChart } from "./price-chart";
import { OrderBook } from "./orderbook";
import { OrderTicket } from "./order-ticket";
import { Button } from "@/components/ui/button";
import { Frame, PanelHeader } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  cn,
  formatCompact,
  formatCount,
  formatPrice,
  formatSignedPct,
  formatSignedUsd,
  formatUsd,
} from "@/lib/utils";

function MarketButton({
  market,
  active,
  onSelect,
}: {
  market: MarketSpec;
  active: boolean;
  onSelect: () => void;
}) {
  const { getMarkPrice } = useExchange();
  const mark = getMarkPrice(market.id);
  return (
    <button
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        "group flex shrink-0 flex-col items-start gap-0.5 border-b-2 px-1 pb-2 pt-2.5 text-left transition-colors duration-150",
        active ? "border-primary" : "border-transparent"
      )}
    >
      <span
        className={cn(
          "text-[13px] font-medium leading-4 transition-colors duration-150",
          active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
        )}
      >
        {market.shortLabel}
      </span>
      <span className="num flex items-baseline gap-1.5 text-[13px] leading-4">
        <span className={cn(active ? "text-foreground" : "text-muted-foreground")}>
          {formatPrice(mark, market.spotPrice >= 4 ? 2 : 3)}
        </span>
        <span
          className={cn(
            "font-medium",
            market.change24hPct >= 0 ? "text-success" : "text-destructive"
          )}
        >
          {formatSignedPct(market.change24hPct, 1)}
        </span>
      </span>
    </button>
  );
}

function SpecCell({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("px-5 py-4", className)}>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 text-[13px] font-medium leading-relaxed text-foreground">{children}</dd>
    </div>
  );
}

export function ExchangeView() {
  const {
    selectedMarketId,
    setSelectedMarketId,
    selectedMarket,
    selectedTenor,
    setSelectedTenor,
    orderBook,
    holdings,
    openOrders,
    getMarkPrice,
    resellHolding,
    openDeliveryModal,
    cancelLimitOrder,
  } = useExchange();

  const tokenMarkets = MARKETS.filter((m) => m.category === "token");
  const gpuMarkets = MARKETS.filter((m) => m.category === "gpu");
  const savingsVsOfficial = Math.round(
    ((selectedMarket.officialPrice - orderBook.midPrice) / selectedMarket.officialPrice) * 100
  );
  const tick = getTickSize(orderBook.midPrice);

  return (
    <div className="space-y-5">
      {/* Instrument rail + telemetry strip */}
      <Frame>
        <div className="flex flex-col border-b border-border lg:flex-row lg:items-end lg:justify-between">
          <div className="no-scrollbar flex min-w-0 items-stretch gap-4 overflow-x-auto px-4 sm:px-5">
            <span className="flex shrink-0 items-center text-[13px] text-muted-foreground">
              Models
            </span>
            {tokenMarkets.map((m) => (
              <MarketButton
                key={m.id}
                market={m}
                active={m.id === selectedMarketId}
                onSelect={() => setSelectedMarketId(m.id)}
              />
            ))}
            <div className="my-2.5 w-px shrink-0 self-stretch bg-border" />
            <span className="flex shrink-0 items-center text-[13px] text-muted-foreground">
              GPUs
            </span>
            {gpuMarkets.map((m) => (
              <MarketButton
                key={m.id}
                market={m}
                active={m.id === selectedMarketId}
                onSelect={() => setSelectedMarketId(m.id)}
              />
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2.5 px-4 pb-3 pt-1 sm:px-5 lg:pb-2.5 lg:pt-0">
            <span className="text-[13px] text-muted-foreground">Tenor</span>
            <Segmented
              size="sm"
              aria-label="Delivery tenor"
              value={selectedTenor}
              onValueChange={setSelectedTenor}
              options={TENORS.map((t) => ({ value: t, label: TENOR_LABEL[t] }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 divide-y divide-border sm:grid-cols-3 sm:divide-y-0 sm:divide-x lg:grid-cols-5">
          <div className="px-4 py-3.5 sm:px-5">
            <div className="text-[13px] text-muted-foreground">CLOB mark price</div>
            <div className="num mt-1.5 flex items-baseline gap-2">
              <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-foreground">
                {formatPrice(orderBook.midPrice)}
              </span>
              <span
                className={cn(
                  "text-[13px] font-medium",
                  selectedMarket.change24hPct >= 0 ? "text-success" : "text-destructive"
                )}
              >
                {formatSignedPct(selectedMarket.change24hPct, 1)}
              </span>
            </div>
          </div>

          <div className="px-4 py-3.5 sm:px-5">
            <div className="text-[13px] text-muted-foreground">
              {selectedMarket.category === "token" ? "Official API rate" : "Hyperscaler peak"}
            </div>
            <div className="num mt-1.5 flex items-baseline gap-2">
              <span className="text-[15px] font-medium text-muted-foreground line-through">
                {formatPrice(selectedMarket.officialPrice, 2)}
              </span>
              <span className="text-[13px] font-semibold text-success">
                {savingsVsOfficial}% lower
              </span>
            </div>
          </div>

          <div className="px-4 py-3.5 sm:px-5">
            <div className="text-[13px] text-muted-foreground">24h volume</div>
            <div className="num mt-1.5 text-[15px] font-semibold text-foreground">
              {formatCompact(selectedMarket.volume24hUsd)}
            </div>
          </div>

          <div className="px-4 py-3.5 sm:px-5">
            <div className="text-[13px] text-muted-foreground">Open receipts</div>
            <div className="num mt-1.5 text-[15px] font-semibold text-foreground">
              {formatCount(selectedMarket.openInterestUnits)}{" "}
              <span className="text-[13px] font-normal text-muted-foreground">
                {selectedMarket.shortUnit}
              </span>
            </div>
          </div>

          <div className="col-span-2 px-4 py-3.5 sm:col-span-1 sm:px-5">
            <div className="text-[13px] text-muted-foreground">Active supply</div>
            <div className="num mt-1.5 text-[15px] font-semibold text-foreground">
              {selectedMarket.activeGpus} GPUs{" "}
              <span className="text-[13px] font-normal text-muted-foreground">
                {selectedMarket.avgTtftMs}ms TTFT
              </span>
            </div>
          </div>
        </div>
      </Frame>

      {/* Unified trading workspace */}
      <Frame>
        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="flex min-w-0 flex-col divide-y divide-border lg:col-span-6">
            <PriceChart />

            <div className="flex flex-1 flex-col">
              <Tabs defaultValue="receipts" className="flex w-full flex-1 flex-col">
                <div className="border-b border-border px-5">
                  <TabsList className="shadow-none">
                    <TabsTrigger value="receipts" className="text-[13px]">
                      Compute receipts
                      <span className="num text-muted-foreground">({holdings.length})</span>
                    </TabsTrigger>
                    <TabsTrigger value="orders" className="text-[13px]">
                      Open limit orders
                      <span className="num text-muted-foreground">({openOrders.length})</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="receipts" className="mt-0 flex-1">
                  {holdings.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 p-10 text-center">
                      <Inbox className="h-5 w-5 text-muted-foreground/60" />
                      <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                        No receipts held. Buy any contract in Hold receipt mode to test
                        secondary resale or physical redemption.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="hidden grid-cols-[1.6fr_repeat(4,minmax(0,1fr))_auto] gap-x-4 border-b border-border px-5 py-2.5 text-[13px] text-muted-foreground sm:grid">
                        <span>Contract</span>
                        <span className="text-right">Entry</span>
                        <span className="text-right">Mark</span>
                        <span className="text-right">Value</span>
                        <span className="text-right">Unrealized PnL</span>
                        <span className="sr-only">Actions</span>
                      </div>
                      <div className="divide-y divide-border">
                        {holdings.map((h) => {
                          const mark = getMarkPrice(h.marketId, h.tenor);
                          const value = mark * h.quantity;
                          const pnl = (mark - h.avgEntryPrice) * h.quantity;
                          const pnlPct = ((mark - h.avgEntryPrice) / h.avgEntryPrice) * 100;
                          return (
                            <div
                              key={h.key}
                              className="grid grid-cols-1 gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-muted/50 sm:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))_auto] sm:items-center sm:gap-x-4"
                            >
                              <div className="min-w-0">
                                <div className="num text-sm font-semibold text-foreground">
                                  {h.quantity} {h.symbol}
                                </div>
                                <div className="mt-0.5 text-[13px] text-muted-foreground">
                                  {TENOR_LABEL[h.tenor]}
                                  {h.tenor !== "SPOT" ? " forward" : ""}
                                </div>
                              </div>
                              <div className="num flex justify-between text-[13px] sm:block sm:text-right">
                                <span className="text-muted-foreground sm:hidden">Entry</span>
                                <span className="text-foreground">{formatPrice(h.avgEntryPrice)}</span>
                              </div>
                              <div className="num flex justify-between text-[13px] sm:block sm:text-right">
                                <span className="text-muted-foreground sm:hidden">Mark</span>
                                <span className="text-foreground">{formatPrice(mark)}</span>
                              </div>
                              <div className="num flex justify-between text-[13px] sm:block sm:text-right">
                                <span className="text-muted-foreground sm:hidden">Value</span>
                                <span className="text-foreground">{formatUsd(value, 2)}</span>
                              </div>
                              <div className="num flex justify-between text-[13px] sm:block sm:text-right">
                                <span className="text-muted-foreground sm:hidden">PnL</span>
                                <span
                                  className={cn(
                                    "font-medium",
                                    pnl >= 0 ? "text-success" : "text-destructive"
                                  )}
                                >
                                  {formatSignedUsd(pnl, 2)}{" "}
                                  <span className="text-muted-foreground">
                                    ({formatSignedPct(pnlPct, 1)})
                                  </span>
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button size="sm" variant="outline" onClick={() => resellHolding(h.key)}>
                                  Resell
                                </Button>
                                <Button size="sm" onClick={() => openDeliveryModal(h.key)}>
                                  Redeem
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="orders" className="mt-0 flex-1">
                  {openOrders.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 p-10 text-center">
                      <Inbox className="h-5 w-5 text-muted-foreground/60" />
                      <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                        No resting limit orders. Click any price level in the order book to
                        prefill a 0% maker-fee limit order.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="hidden grid-cols-[64px_1.6fr_repeat(2,minmax(0,1fr))_auto] gap-x-4 border-b border-border px-5 py-2.5 text-[13px] text-muted-foreground sm:grid">
                        <span>Side</span>
                        <span>Contract</span>
                        <span className="text-right">Limit price</span>
                        <span className="text-right">Quantity</span>
                        <span className="sr-only">Cancel</span>
                      </div>
                      <div className="divide-y divide-border">
                        {openOrders.map((o) => (
                          <div
                            key={o.id}
                            className="grid grid-cols-1 gap-2 px-5 py-3 text-[13px] transition-colors duration-150 hover:bg-muted/50 sm:grid-cols-[64px_1.6fr_repeat(2,minmax(0,1fr))_auto] sm:items-center sm:gap-x-4"
                          >
                            <span
                              className={cn(
                                "font-semibold",
                                o.side === "BUY" ? "text-success" : "text-destructive"
                              )}
                            >
                              {o.side === "BUY" ? "Buy" : "Sell"}
                            </span>
                            <span className="num font-medium text-foreground">
                              {o.symbol}{" "}
                              <span className="font-normal text-muted-foreground">
                                {TENOR_LABEL[o.tenor]}
                              </span>
                            </span>
                            <span className="num text-foreground sm:text-right">
                              {formatPrice(o.price)}
                            </span>
                            <span className="num text-foreground sm:text-right">{o.quantity}</span>
                            <span className="sm:text-right">
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => cancelLimitOrder(o.id)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Cancel</span>
                              </Button>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-3">
            <OrderBook />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <OrderTicket />
          </div>
        </div>
      </Frame>

      {/* Contract specifications */}
      <Frame>
        <PanelHeader
          title="Contract specifications"
          description={`${selectedMarket.name}, standardized for Trade-or-Deliver settlement on Base Denim.`}
        />
        <dl className="grid grid-cols-1 divide-y divide-border border-t border-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <SpecCell label="Contract unit">
            1 {selectedMarket.symbol} = {selectedMarket.unitLabel}
          </SpecCell>
          <SpecCell label="Tick size and spread">
            {formatPrice(tick, tick < 0.01 ? 3 : 2)} tick, {orderBook.spreadBps} bps spread
          </SpecCell>
          <SpecCell label="Forward curve">
            30D {formatPrice(getEffectivePrice(selectedMarket, "30D"))}, 90D{" "}
            {formatPrice(getEffectivePrice(selectedMarket, "90D"))}
          </SpecCell>
          <SpecCell label="Cloud backstop cap">
            {formatPrice(selectedMarket.cloudBackstopCeiling, 2)} per {selectedMarket.shortUnit}
          </SpecCell>
        </dl>
        <dl className="grid grid-cols-1 divide-y divide-border border-t border-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <SpecCell label="Delivery SLA">{selectedMarket.slaGrade}</SpecCell>
          <SpecCell label="Verification">
            {selectedMarket.teeAvailable
              ? "NVIDIA TEE attestation + 2% optimistic logit sampling"
              : "2% optimistic logit sampling"}
          </SpecCell>
          <SpecCell label="Fees">0.40% taker, 0% maker, native USDC</SpecCell>
          <SpecCell label="Vendor dispersion">{selectedMarket.vendorDispersionLabel}</SpecCell>
        </dl>
        <div className="border-t border-border px-5 py-4">
          <p className="max-w-4xl text-[13px] leading-relaxed text-muted-foreground">
            {selectedMarket.description}
          </p>
        </div>
      </Frame>
    </div>
  );
}
