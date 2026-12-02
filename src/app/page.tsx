"use client";

import React from "react";
import { useExchange } from "@/context/exchange-context";
import { TopNav } from "@/components/layout/top-nav";
import { ExchangeView } from "@/components/exchange/exchange-view";
import { FastLanesView } from "@/components/fast-lanes/fast-lanes-view";
import { MiningView } from "@/components/mining/mining-view";
import { PortfolioView } from "@/components/portfolio/portfolio-view";
import { DeliveryModal } from "@/components/portfolio/delivery-modal";
import { ToastStack } from "@/components/demo/toast-stack";

export default function HomePage() {
  const { activeTab } = useExchange();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopNav />

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6">
        {activeTab === "exchange" && <ExchangeView />}
        {activeTab === "fast-lanes" && <FastLanesView />}
        {activeTab === "mining" && <MiningView />}
        {activeTab === "portfolio" && <PortfolioView />}
      </main>

      <footer className="mt-8 border-t border-border bg-card">
        <div className="num mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-semibold text-foreground">Hash2Token</span>
            <span className="mx-2 text-border">/</span>
            <span>Open-weight inference and physical GPU exchange on Base Denim</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>200ms blocks</span>
            <span>x402 agent pay</span>
            <span>0.40% taker, 0% maker</span>
            <span>Native USDC</span>
          </div>
        </div>
      </footer>

      <DeliveryModal />
      <ToastStack />
    </div>
  );
}
