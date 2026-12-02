"use client";

import React, { useEffect, useState } from "react";
import { useExchange } from "@/context/exchange-context";
import { MARKETS } from "@/lib/markets";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/code-block";
import { InputGroup } from "@/components/ui/input";
import { shortHash } from "@/lib/utils";

export function DeliveryModal() {
  const { deliveryModalKey, closeDeliveryModal, holdings, redeemHolding } = useExchange();
  const holding = holdings.find((h) => h.key === deliveryModalKey) ?? null;
  const market = holding
    ? MARKETS.find((m) => m.id === holding.marketId) ?? MARKETS[0]
    : null;

  const [qtyInput, setQtyInput] = useState<string>("5");
  const [delivered, setDelivered] = useState<{
    qty: number;
    txHash: string;
    blockNumber: number;
    symbol: string;
    category: "token" | "gpu";
    sampleResponse: string;
    teeAvailable: boolean;
  } | null>(null);
  const [streamedText, setStreamedText] = useState<string>("");

  useEffect(() => {
    if (holding) {
      setQtyInput(String(Math.min(5, holding.quantity)));
      setDelivered(null);
      setStreamedText("");
    }
  }, [deliveryModalKey, holding?.key]);

  useEffect(() => {
    if (!delivered) return;
    const full = delivered.sampleResponse;
    let idx = 0;
    setStreamedText("");
    const timer = setInterval(() => {
      idx += 8;
      setStreamedText(full.slice(0, idx));
      if (idx >= full.length) clearInterval(timer);
    }, 22);
    return () => clearInterval(timer);
  }, [delivered]);

  const handleBurnAndDeliver = () => {
    if (!holding || !market) return;
    const qty = Math.min(holding.quantity, Math.max(1, Number(qtyInput) || 1));
    const res = redeemHolding(holding.key, qty);
    if (res.ok && res.txHash && res.blockNumber) {
      setDelivered({
        qty,
        txHash: res.txHash,
        blockNumber: res.blockNumber,
        symbol: holding.symbol,
        category: holding.category,
        sampleResponse: market.sampleResponse,
        teeAvailable: market.teeAvailable,
      });
    }
  };

  const apiKeyDemo = delivered ? `h2t_live_${delivered.txHash.slice(2, 18)}` : "";

  return (
    <Dialog
      open={Boolean(deliveryModalKey)}
      onOpenChange={(open) => {
        if (!open) {
          setDelivered(null);
          closeDeliveryModal();
        }
      }}
    >
      <DialogContent className="max-w-xl">
        {!delivered && holding && market ? (
          <>
            <DialogHeader>
              <DialogTitle>Redeem {holding.symbol} for physical delivery</DialogTitle>
              <DialogDescription>
                Burn on-chain receipts to activate verified{" "}
                {holding.category === "token"
                  ? "OpenAI-compatible API quota"
                  : "bare-metal or container GPU capacity"}
                .
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 divide-x divide-border border-y border-border py-3 text-[13px]">
                <div className="pr-4">
                  <div className="text-muted-foreground">Held balance</div>
                  <div className="num mt-0.5 font-semibold text-foreground">
                    {holding.quantity} {holding.symbol} ({holding.tenor})
                  </div>
                </div>
                <div className="pl-4">
                  <div className="text-muted-foreground">SLA guarantee</div>
                  <div className="mt-0.5 font-semibold text-success">{market.slaGrade}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="redeem-qty" className="text-[13px] font-medium text-foreground">
                  Quantity to burn for delivery
                </label>
                <InputGroup
                  id="redeem-qty"
                  type="number"
                  step="any"
                  min="0"
                  max={holding.quantity}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  suffix={holding.symbol}
                  action={
                    <button
                      type="button"
                      onClick={() => setQtyInput(String(holding.quantity))}
                      className="rounded px-1.5 py-1 text-[13px] font-medium text-link hover:underline"
                    >
                      All
                    </button>
                  }
                />
                <p className="text-[13px] text-muted-foreground">
                  Remaining{" "}
                  <strong className="num font-semibold text-foreground">
                    {Math.max(0, holding.quantity - (Number(qtyInput) || 0))} {holding.symbol}
                  </strong>{" "}
                  stays liquid in your wallet for secondary CLOB resale.
                </p>
              </div>

              <p className="border-t border-border pt-3 text-[13px] leading-relaxed text-muted-foreground">
                Verified automatically via 2% optimistic logit sampling
                {market.teeAvailable
                  ? " and NVIDIA H100/H200 hardware TEE SHA-256 attestation"
                  : ""}
                . Non-compliant miners are slashed within 200ms Base Denim blocks.
              </p>

              <DialogFooter>
                <Button variant="outline" onClick={closeDeliveryModal}>
                  Keep holding
                </Button>
                <Button variant="success" onClick={handleBurnAndDeliver}>
                  Burn receipt and deliver
                </Button>
              </DialogFooter>
            </div>
          </>
        ) : delivered ? (
          <>
            <DialogHeader>
              <DialogTitle>
                Delivery active, {delivered.qty} {delivered.symbol} burned
              </DialogTitle>
              <DialogDescription className="font-mono-code">
                Base Denim block #{delivered.blockNumber.toLocaleString()} /{" "}
                {shortHash(delivered.txHash)} / settled in 191ms
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-y border-border py-3">
                <div className="min-w-0">
                  <div className="text-[13px] text-muted-foreground">
                    {delivered.category === "token"
                      ? "Provisioned OpenAI-compatible API key"
                      : "Provisioned dedicated GPU lease token"}
                  </div>
                  <div className="font-mono-code mt-0.5 truncate text-[13px] font-semibold text-foreground">
                    {apiKeyDemo}
                  </div>
                </div>
                <CopyButton text={apiKeyDemo} tone="light" className="shrink-0" />
              </div>

              <div className="space-y-2.5 rounded-lg border border-[#1d222c] bg-terminal p-4 text-[#f1f3f7]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2 text-[13px] text-[#9aa3b5]">
                  <span>Smart router to bonded vLLM miner (node-sg-19)</span>
                  <span className="text-[#5fe0a8]">
                    Logits verified{delivered.teeAvailable ? ", TEE SHA-256 OK" : ""}
                  </span>
                </div>
                <pre className="font-mono-code min-h-[120px] whitespace-pre-wrap text-[13px] leading-relaxed text-[#e6e9ef]">
                  {streamedText}
                  <span className="animate-caret ml-0.5 inline-block h-3.5 w-1.5 bg-[#5fe0a8] align-middle" />
                </pre>
              </div>

              <DialogFooter>
                <Button
                  onClick={() => {
                    setDelivered(null);
                    closeDeliveryModal();
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
