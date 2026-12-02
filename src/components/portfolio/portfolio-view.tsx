"use client";

import React from "react";
import { useExchange, SETTLEMENT_TYPE_LABEL } from "@/context/exchange-context";
import { TENOR_LABEL } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { Frame, PageHeader, PanelHeader, Stat, StatusDot } from "@/components/ui/panel";
import {
  cn,
  formatPrice,
  formatSignedUsd,
  formatUsd,
  formatUtcTime,
  shortHash,
} from "@/lib/utils";

export function PortfolioView() {
  const {
    usdcBalance,
    holdings,
    deployedNodes,
    settlementLog,
    getMarkPrice,
    resellHolding,
    openDeliveryModal,
    setActiveTab,
    baseBlock,
  } = useExchange();

  const receiptsMarketVal = holdings.reduce(
    (sum, h) => sum + getMarkPrice(h.marketId, h.tenor) * h.quantity,
    0
  );
  const receiptsCostBasis = holdings.reduce((sum, h) => sum + h.avgEntryPrice * h.quantity, 0);
  const unrealizedPnl = receiptsMarketVal - receiptsCostBasis;
  const totalMinerEarned = deployedNodes.reduce((s, n) => s + n.earnedUsdc, 0);
  const totalMinerBond = deployedNodes.reduce((s, n) => s + n.stakeUsdc, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Receipts portfolio and settlement ledger"
        description="Manage tradable ERC-20 compute receipts, inspect live GPU mining payouts, and audit Base Denim settlements."
        meta={<span className="num">Base Denim block #{baseBlock.toLocaleString()}</span>}
      />

      {/* KPI strip */}
      <Frame>
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <Stat
            label="Liquid Base USDC"
            value={formatUsd(usdcBalance, 2)}
            sub="Native Circle USDC, x402 ready"
          />
          <Stat
            label="Compute receipts value"
            value={formatUsd(receiptsMarketVal, 2)}
            sub={
              <span className={unrealizedPnl >= 0 ? "text-success" : "text-destructive"}>
                Unrealized PnL {formatSignedUsd(unrealizedPnl, 2)}
              </span>
            }
          />
          <Stat
            label="Useful mining earned"
            value={`+${formatUsd(totalMinerEarned, 4)}`}
            valueClassName="text-success"
            sub={`${deployedNodes.length} ${
              deployedNodes.length === 1 ? "node" : "nodes"
            }, $${totalMinerBond.toLocaleString()} bonded`}
          />
          <Stat
            label="Settlement finality"
            value="192 ms"
            sub="200ms canonical blocks, 2% logit audit"
          />
        </div>
      </Frame>

      {/* Receipts + miner nodes */}
      <Frame>
        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="flex min-w-0 flex-col lg:col-span-7">
            <PanelHeader
              className="border-b border-border"
              title="Tradable compute receipts"
              description="Resell back onto the unified CLOB for USDC or burn for physical delivery."
              actions={
                <Button size="sm" variant="outline" onClick={() => setActiveTab("exchange")}>
                  Trade on CLOB
                </Button>
              }
            />

            {holdings.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-muted-foreground">
                No active receipts. Buy any open-model or GPU contract on the Exchange or OTC
                desk.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {holdings.map((h) => {
                  const mark = getMarkPrice(h.marketId, h.tenor);
                  const val = mark * h.quantity;
                  const pnl = (mark - h.avgEntryPrice) * h.quantity;
                  return (
                    <div
                      key={h.key}
                      className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors duration-150 hover:bg-muted/40 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5">
                          <span className="num text-sm font-semibold text-foreground">
                            {h.quantity} {h.symbol}
                          </span>
                          <span className="text-[13px] text-muted-foreground">
                            {TENOR_LABEL[h.tenor]}
                            {h.tenor !== "SPOT" ? " forward" : ""},{" "}
                            {h.category === "token" ? "token receipt" : "GPU-hr receipt"}
                          </span>
                        </div>
                        <div className="num flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-muted-foreground">
                          <span>Entry {formatPrice(h.avgEntryPrice)}</span>
                          <span>Mark {formatPrice(mark)}</span>
                          <span>Value {formatUsd(val, 2)}</span>
                          <span
                            className={cn(
                              "font-medium",
                              pnl >= 0 ? "text-success" : "text-destructive"
                            )}
                          >
                            {formatSignedUsd(pnl, 2)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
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
            )}
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-5">
            <PanelHeader
              className="border-b border-border"
              title="Active GPU miner nodes"
              description="Streaming USDC payouts from inference and vaults."
              actions={
                <Button size="sm" variant="outline" onClick={() => setActiveTab("mining")}>
                  Deploy node
                </Button>
              }
            />

            <div className="divide-y divide-border">
              {deployedNodes.map((n) => (
                <div key={n.id} className="space-y-1.5 px-5 py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <StatusDot tone="success" live className="self-center" />
                      <span className="font-mono-code truncate text-[13px] font-semibold text-foreground">
                        {n.id}
                      </span>
                      <span className="num shrink-0 text-[13px] text-muted-foreground">
                        {n.gpuCount}x {n.gpuType}
                      </span>
                    </div>
                    <span className="num shrink-0 text-sm font-semibold text-success">
                      +{formatUsd(n.earnedUsdc, 4)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pl-4 text-[13px] text-muted-foreground">
                    <span className="truncate">{n.activeLane}</span>
                    <span className="num shrink-0">
                      ~${(n.estHourlyUsdc * n.gpuCount).toFixed(2)}/hr, bond ${n.stakeUsdc}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Frame>

      {/* Settlement audit table */}
      <Frame>
        <PanelHeader
          className="border-b border-border"
          title="Base Denim settlement audit log"
          description="Every CLOB execution, resale, physical redemption, Auto-Taker x402 call, and OTC block recorded on Base L2."
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="whitespace-nowrap py-3 pl-5 pr-4 font-medium">Time (UTC)</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Type</th>
                <th className="min-w-[220px] px-4 py-3 font-medium">Event</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Block and tx</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Verification</th>
                <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Finality</th>
                <th className="whitespace-nowrap py-3 pl-4 pr-5 text-right font-medium">
                  USDC flow
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {settlementLog.map((row) => (
                <tr key={row.id} className="transition-colors duration-150 hover:bg-muted/40">
                  <td className="num whitespace-nowrap py-3 pl-5 pr-4 text-muted-foreground">
                    {formatUtcTime(row.timestampMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-foreground">
                      {SETTLEMENT_TYPE_LABEL[row.type]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{row.summary}</td>
                  <td className="font-mono-code whitespace-nowrap px-4 py-3 text-muted-foreground">
                    #{row.blockNumber.toLocaleString()} / {shortHash(row.txHash)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {row.auditBadge}
                  </td>
                  <td className="num whitespace-nowrap px-4 py-3 text-right text-success">
                    {row.latencyMs}ms
                  </td>
                  <td
                    className={cn(
                      "num whitespace-nowrap py-3 pl-4 pr-5 text-right font-semibold",
                      row.usdcDelta > 0
                        ? "text-success"
                        : row.usdcDelta < 0
                        ? "text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {row.usdcDelta === 0
                      ? "Burn, 0 USDC"
                      : formatSignedUsd(row.usdcDelta, Math.abs(row.usdcDelta) < 0.05 ? 5 : 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Frame>
    </div>
  );
}
