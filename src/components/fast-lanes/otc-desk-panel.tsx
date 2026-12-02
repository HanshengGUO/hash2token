"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useExchange } from "@/context/exchange-context";
import { MARKETS, Tenor, TENORS, TENOR_LABEL, getEffectivePrice } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { Frame, StatusDot } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatPrice, formatUsd, shortHash } from "@/lib/utils";

export function OtcDeskPanel() {
  const { executeOtcBlock, setActiveTab } = useExchange();
  const [marketId, setMarketId] = useState<string>("QWEN3.8-1M");
  const [tenor, setTenor] = useState<Tenor>("30D");
  const [quantity, setQuantity] = useState<number>(500);
  const [b20Kyc, setB20Kyc] = useState<boolean>(true);
  const [zkHidden, setZkHidden] = useState<boolean>(true);
  const [lastTx, setLastTx] = useState<string | null>(null);

  const market = MARKETS.find((m) => m.id === marketId) ?? MARKETS[0];
  const baseRate = getEffectivePrice(market, tenor);
  const otcUnitPrice = Number((baseRate * 0.975).toFixed(3));
  const estimatedSpotSlippagePrice = Number((baseRate * 1.042).toFixed(3));
  const notional = quantity * otcUnitPrice;
  const otcFee = notional * 0.001; // 0.10% institutional OTC fee
  const totalPay = notional + otcFee;
  const slippageSaved = (estimatedSpotSlippagePrice - otcUnitPrice) * quantity;

  const tokenMarkets = MARKETS.filter((m) => m.category === "token");
  const gpuMarkets = MARKETS.filter((m) => m.category === "gpu");

  const handleExecute = () => {
    const res = executeOtcBlock({
      marketId: market.id,
      tenor,
      quantity,
      unitPrice: otcUnitPrice,
      b20Kyc,
      zkHidden,
    });
    if (res.ok && res.txHash) {
      setLastTx(res.txHash);
    }
  };

  return (
    <Frame>
      <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Block request builder */}
        <div className="flex min-w-0 flex-col divide-y divide-border lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 p-5">
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-foreground">
                Request a firm block quote
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Source large token or GPU blocks directly from Managed GPU Vaults with zero
                spot-book slippage.
              </p>
            </div>
            <span className="num text-[13px] text-muted-foreground">0.10% OTC fee</span>
          </div>

          <div className="space-y-6 p-5">
            <div className="space-y-2">
              <label
                htmlFor="otc-asset-select"
                className="block text-[13px] font-medium text-foreground"
              >
                Compute or open-model contract
              </label>
              <Select value={marketId} onValueChange={setMarketId}>
                <SelectTrigger id="otc-asset-select" aria-label="OTC contract">
                  <SelectValue placeholder="Select a contract" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Open-weight models, per 1M output tokens</SelectLabel>
                    {tokenMarkets.map((m) => (
                      <SelectItem
                        key={m.id}
                        value={m.id}
                        meta={`${formatPrice(m.spotPrice, 2)} spot`}
                      >
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Physical GPUs, per GPU-hr</SelectLabel>
                    {gpuMarkets.map((m) => (
                      <SelectItem
                        key={m.id}
                        value={m.id}
                        meta={`${formatPrice(m.spotPrice, 2)} spot`}
                      >
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <p className="text-[13px] text-muted-foreground">
                {market.releaseInfo}. {market.vendorDispersionLabel}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <span className="block text-[13px] font-medium text-foreground">
                  Delivery tenor
                </span>
                <Segmented
                  fullWidth
                  aria-label="Delivery tenor"
                  value={tenor}
                  onValueChange={setTenor}
                  options={TENORS.map((t) => ({ value: t, label: TENOR_LABEL[t] }))}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="font-medium text-foreground">Block size</span>
                  <span className="num font-semibold text-link">
                    {quantity.toLocaleString()} {market.shortUnit}
                  </span>
                </div>
                <div className="pt-1.5">
                  <Slider
                    value={[quantity]}
                    min={100}
                    max={2000}
                    step={50}
                    onValueChange={(v) => setQuantity(v[0])}
                    aria-label="Block size"
                  />
                </div>
                <div className="num flex justify-between text-[13px] text-muted-foreground">
                  <span>100</span>
                  <span>2,000</span>
                </div>
              </div>
            </div>

            <div className="divide-y divide-border border-y border-border">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="text-[13px] font-medium text-foreground">
                    Base Denim B20 KYC pool
                  </div>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    Enforces on-chain{" "}
                    <code className="font-mono-code text-foreground/80">
                      AND(KYC_PASS, NOT_OFAC)
                    </code>{" "}
                    through PolicyRegistry.
                  </p>
                </div>
                <Switch
                  checked={b20Kyc}
                  onCheckedChange={setB20Kyc}
                  aria-label="Toggle B20 KYC pool"
                />
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="text-[13px] font-medium text-foreground">ZK hidden block</div>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    Shields institutional block size from public order-flow leakage before
                    settlement.
                  </p>
                </div>
                <Switch
                  checked={zkHidden}
                  onCheckedChange={setZkHidden}
                  aria-label="Toggle ZK hidden block"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Firm quote + execution */}
        <div className="flex min-w-0 flex-col divide-y divide-border lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2 p-5">
            <div>
              <h3 className="text-[15px] font-semibold text-foreground">Firm vault quote</h3>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Backed 1:1 by Managed GPU Vaults #01 to #04
              </p>
            </div>
            <span className="flex items-center gap-2 text-[13px] font-medium text-success">
              <StatusDot tone="success" live />
              Guaranteed fill
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-5 p-5">
            <div className="space-y-1 border-b border-border pb-4">
              <div className="text-[13px] text-muted-foreground">
                Fixed all-in price ({market.symbol}, {TENOR_LABEL[tenor]})
              </div>
              <div className="num text-[30px] font-semibold leading-tight tracking-[-0.02em] text-foreground">
                {formatPrice(otcUnitPrice)}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  / {market.shortUnit}
                </span>
              </div>
              <div className="num text-[13px] font-medium text-success">
                Saves {formatUsd(slippageSaved, 2)} vs sweeping the public order book
              </div>
            </div>

            <div className="num space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Block volume</span>
                <span className="font-medium text-foreground">
                  {quantity.toLocaleString()} {market.symbol}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Compliance mode</span>
                <span className="font-medium text-foreground">
                  {b20Kyc ? "B20 KYC" : "Open pool"}
                  {zkHidden ? ", ZK hidden" : ""}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">OTC fee (0.10%)</span>
                <span className="font-medium text-foreground">{formatUsd(otcFee, 2)}</span>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-2.5 text-sm font-semibold text-foreground">
                <span>Total settlement</span>
                <span>{formatUsd(totalPay, 2)} USDC</span>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Executing mints{" "}
              <strong className="font-semibold text-foreground">
                {quantity.toLocaleString()} {market.symbol}
              </strong>{" "}
              ERC-20 receipts directly into your wallet. Redeem them anytime for physical
              delivery or resell surplus blocks on the unified CLOB.
            </p>

            <Button size="lg" onClick={handleExecute} className="mt-auto w-full">
              Execute firm OTC block ({formatUsd(totalPay, 2)})
            </Button>

            {lastTx && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-success/30 bg-success/[0.06] px-4 py-3 text-[13px]">
                <div className="min-w-0">
                  <div className="font-semibold text-success">Settled on Base Denim, 196ms</div>
                  <div className="font-mono-code mt-0.5 truncate text-muted-foreground">
                    {shortHash(lastTx)}
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab("portfolio")}
                  className="inline-flex shrink-0 items-center gap-1 font-medium text-link hover:underline"
                >
                  <span>View receipts</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Frame>
  );
}
