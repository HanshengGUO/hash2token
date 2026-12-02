"use client";

import React from "react";
import { PageHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AutoTakerPanel } from "./auto-taker-panel";
import { OtcDeskPanel } from "./otc-desk-panel";

export function FastLanesView() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Direct inference API and institutional OTC desk"
        description="Access exchange clearing prices without managing limit orders. Route single requests through Auto-Taker or lock bulk blocks directly from Managed GPU Vaults."
      />

      <Tabs defaultValue="auto-taker" className="w-full">
        <TabsList>
          <TabsTrigger value="auto-taker">Direct Auto-Taker API (x402)</TabsTrigger>
          <TabsTrigger value="otc">Institutional OTC / RFQ desk</TabsTrigger>
        </TabsList>

        <TabsContent value="auto-taker">
          <AutoTakerPanel />
        </TabsContent>
        <TabsContent value="otc">
          <OtcDeskPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
