"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useExchange } from "@/context/exchange-context";
import { Button } from "@/components/ui/button";
import { InputGroup } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { cn, formatUsd } from "@/lib/utils";

export function OrderTicket() {
  const {
    selectedMarket,
    selectedTenor,
    orderBook,
    usdcBalance,
    holdings,
    h2tStaker,
    setH2tStaker,
    takerFeeRate,
    ticketPrefillPrice,
    setTicketPrefillPrice,
    placeClobOrder,
    setActiveTab,
  } = useExchange();

  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [priceInput, setPriceInput] = useState<string>(orderBook.asks[0].price.toFixed(3));
  const [qtyInput, setQtyInput] = useState<string>("20");
  const [intent, setIntent] = useState<"HOLD" | "INSTANT_DELIVERY">("HOLD");

  const holdingKey = `${selectedMarket.id}:${selectedTenor}`;
  const currentHolding = holdings.find((h) => h.key === holdingKey);

  useEffect(() => {
    if (ticketPrefillPrice !== null) {
      setOrderType("LIMIT");
      setPriceInput(ticketPrefillPrice.toFixed(3));
      setTicketPrefillPrice(null);
    }
  }, [ticketPrefillPrice, setTicketPrefillPrice]);

  useEffect(() => {
    if (orderType === "MARKET") {
      const ref = side === "BUY" ? orderBook.asks[0].price : orderBook.bids[0].price;
      setPriceInput(ref.toFixed(3));
    }
  }, [selectedMarket.id, selectedTenor, side, orderType, orderBook]);

  const qty = Math.max(0, Number(qtyInput) || 0);
  const effectivePrice =
    orderType === "MARKET"
      ? side === "BUY"
        ? orderBook.asks[0].price
        : orderBook.bids[0].price
      : Math.max(0, Number(priceInput) || 0);

  const gross = qty * effectivePrice;
  const isMaker =
    orderType === "LIMIT" &&
    ((side === "BUY" && effectivePrice < orderBook.asks[0].price) ||
      (side === "SELL" && effectivePrice > orderBook.bids[0].price));
  const estFee = isMaker ? 0 : gross * takerFeeRate;
  const totalUsdc = side === "BUY" ? gross + estFee : Math.max(0, gross - estFee);
  const officialEquivalent = qty * selectedMarket.officialPrice;
  const estSavings = Math.max(0, officialEquivalent - totalUsdc);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    placeClobOrder({
      marketId: selectedMarket.id,
      tenor: selectedTenor,
      side,
      orderType,
      price: effectivePrice,
      quantity: qty,
      intent,
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-baseline justify-between gap-2 border-b border-border px-5 py-3.5">
        <h2 className="text-[15px] font-semibold text-foreground">Order ticket</h2>
        <span className="num text-[13px] text-muted-foreground">{selectedMarket.symbol}</span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <Segmented
          fullWidth
          size="lg"
          aria-label="Order side"
          value={side}
          onValueChange={setSide}
          options={[
            {
              value: "BUY",
              label: "Buy",
              activeClassName: "bg-success text-success-foreground shadow-none",
            },
            {
              value: "SELL",
              label: "Sell / resell",
              activeClassName: "bg-destructive text-destructive-foreground shadow-none",
            },
          ]}
        />

        <div className="flex items-center justify-between gap-3">
          <Segmented
            size="sm"
            aria-label="Order type"
            value={orderType}
            onValueChange={setOrderType}
            options={[
              { value: "MARKET", label: "Market" },
              { value: "LIMIT", label: "Limit, 0% maker" },
            ]}
          />
          <span className="num shrink-0 text-[13px] text-muted-foreground">
            {side === "BUY"
              ? `${formatUsd(usdcBalance, 0)} available`
              : `${currentHolding?.quantity ?? 0} held`}
          </span>
        </div>

        {side === "BUY" && (
          <div className="space-y-1.5" role="radiogroup" aria-label="Settlement mode">
            <div className="text-[13px] font-medium text-foreground">Settlement mode</div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    value: "HOLD",
                    title: "Hold receipt",
                    body: "Resell later, zero GPU burn",
                  },
                  {
                    value: "INSTANT_DELIVERY",
                    title: "Deliver now",
                    body: "Burn for live API or GPU quota",
                  },
                ] as const
              ).map((option) => {
                const active = intent === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setIntent(option.value)}
                    className={cn(
                      "rounded-md border p-2.5 text-left transition-[border-color,background-color,box-shadow] duration-150",
                      active
                        ? "border-primary bg-accent ring-1 ring-primary/30"
                        : "border-border bg-card hover:border-input hover:bg-muted/60"
                    )}
                  >
                    <div
                      className={cn(
                        "text-[13px] font-semibold",
                        active ? "text-accent-foreground" : "text-foreground"
                      )}
                    >
                      {option.title}
                    </div>
                    <div className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
                      {option.body}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between text-[13px]">
              <label htmlFor="ticket-price" className="font-medium text-foreground">
                Price
              </label>
              {orderType === "MARKET" && (
                <span className="text-muted-foreground">
                  Best {side === "BUY" ? "ask" : "bid"} fills instantly
                </span>
              )}
            </div>
            <InputGroup
              id="ticket-price"
              type="number"
              step="any"
              min="0"
              value={priceInput}
              disabled={orderType === "MARKET"}
              onChange={(e) => setPriceInput(e.target.value)}
              suffix={`USDC / ${selectedMarket.shortUnit}`}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between text-[13px]">
              <label htmlFor="ticket-qty" className="font-medium text-foreground">
                Quantity
              </label>
              {side === "SELL" && !currentHolding && (
                <span className="text-muted-foreground">No receipt held for this tenor</span>
              )}
            </div>
            <InputGroup
              id="ticket-qty"
              type="number"
              step="any"
              min="0"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              suffix={selectedMarket.shortUnit}
              action={
                side === "SELL" && currentHolding ? (
                  <button
                    type="button"
                    onClick={() => setQtyInput(String(currentHolding.quantity))}
                    className="rounded px-1.5 py-1 text-[13px] font-medium text-link hover:underline"
                  >
                    Max
                  </button>
                ) : undefined
              }
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[10, 25, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQtyInput(String(preset))}
                  className={cn(
                    "num rounded-md border py-1.5 text-[13px] transition-colors duration-150",
                    Number(qtyInput) === preset
                      ? "border-primary bg-accent font-medium text-accent-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-y border-border py-2.5">
            <div>
              <div className="text-[13px] font-medium text-foreground">Stake $H2T fee rebate</div>
              <div className="text-[13px] text-muted-foreground">
                Taker fee 0.40% reduced to 0.15%
              </div>
            </div>
            <Switch
              checked={h2tStaker}
              onCheckedChange={setH2tStaker}
              aria-label="Stake H2T for a taker fee rebate"
            />
          </div>

          <div className="num mt-auto space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Notional</span>
              <span className="font-medium text-foreground">{formatUsd(gross, 2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Fee ({isMaker ? "0% maker" : `${(takerFeeRate * 100).toFixed(2)}% taker`})
              </span>
              <span className="font-medium text-foreground">{formatUsd(estFee, 3)}</span>
            </div>
            {side === "BUY" && estSavings > 0.004 && (
              <div className="flex justify-between text-success">
                <span>Savings vs official</span>
                <span className="font-semibold">+{formatUsd(estSavings, 2)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2.5 text-sm font-semibold text-foreground">
              <span>{side === "BUY" ? "Total pay" : "Net receive"}</span>
              <span>{formatUsd(totalUsdc, 2)} USDC</span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            variant={side === "BUY" ? "success" : "destructive"}
            className="w-full"
          >
            {side === "BUY"
              ? intent === "HOLD"
                ? `Buy ${qty} ${selectedMarket.symbol}`
                : `Buy and deliver ${qty} ${selectedMarket.symbol}`
              : `Sell ${qty} ${selectedMarket.symbol}`}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => setActiveTab("fast-lanes")}
          className="flex items-center justify-between border-t border-border pt-3 text-[13px] text-muted-foreground transition-colors duration-150 hover:text-link"
        >
          <span>Skip the order book with Direct API or OTC</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
}
