"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import {
  MARKETS,
  MarketSpec,
  Tenor,
  TENOR_LABEL,
  OrderBookSnapshot,
  buildOrderBook,
  getEffectivePrice,
} from "@/lib/markets";
import { formatPrice, formatUsd, generateBaseTxHash } from "@/lib/utils";

export type AppTab = "exchange" | "fast-lanes" | "mining" | "portfolio";

export interface ReceiptHolding {
  key: string; // `${marketId}:${tenor}`
  marketId: string;
  symbol: string;
  tenor: Tenor;
  quantity: number;
  avgEntryPrice: number;
  category: "token" | "gpu";
}

export interface OpenLimitOrder {
  id: string;
  marketId: string;
  symbol: string;
  tenor: Tenor;
  side: "BUY" | "SELL";
  price: number;
  quantity: number;
  intent: "HOLD" | "INSTANT_DELIVERY";
  createdAt: string;
}

export interface TapeEvent {
  id: string;
  time: string;
  marketId: string;
  price: number;
  size: number;
  side: "BUY" | "SELL";
  tag: "CLOB" | "AUTO-TAKER" | "REDEEM" | "OTC";
}

export interface SettlementRecord {
  id: string;
  txHash: string;
  blockNumber: number;
  timestampMs: number;
  type:
    | "CLOB_BUY"
    | "CLOB_RESELL"
    | "REDEEM_DELIVERY"
    | "AUTO_TAKER_X402"
    | "OTC_BLOCK"
    | "MINER_DEPLOY";
  summary: string;
  usdcDelta: number;
  feeUsdc: number;
  latencyMs: number;
  auditBadge: string;
}

export interface DeployedMinerNode {
  id: string;
  gpuType: "A100" | "H100" | "H200";
  gpuCount: number;
  modelId: string;
  mode: "SELF_HOSTED" | "MANAGED_VAULT";
  stakeUsdc: number;
  estHourlyUsdc: number;
  earnedUsdc: number;
  activeLane: string;
  uptimePct: number;
  deployedAt: string;
}

export const SETTLEMENT_TYPE_LABEL: Record<SettlementRecord["type"], string> = {
  CLOB_BUY: "CLOB buy",
  CLOB_RESELL: "CLOB resale",
  REDEEM_DELIVERY: "Delivery",
  AUTO_TAKER_X402: "Auto-Taker",
  OTC_BLOCK: "OTC block",
  MINER_DEPLOY: "Node bond",
};

export const TOAST_DURATION_MS = 5500;

export interface ToastNotice {
  id: string;
  title: string;
  description: string;
  txHash?: string;
  variant: "success" | "info" | "warning";
}

interface ExchangeContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  selectedMarketId: string;
  setSelectedMarketId: (id: string) => void;
  selectedMarket: MarketSpec;
  selectedTenor: Tenor;
  setSelectedTenor: (t: Tenor) => void;
  orderBook: OrderBookSnapshot;
  getOrderBookFor: (marketId: string, tenor?: Tenor) => OrderBookSnapshot;
  getMarkPrice: (marketId: string, tenor?: Tenor) => number;
  baseBlock: number;
  baseTimeMs: number;
  usdcBalance: number;
  h2tStaker: boolean;
  setH2tStaker: (v: boolean) => void;
  takerFeeRate: number;
  holdings: ReceiptHolding[];
  openOrders: OpenLimitOrder[];
  recentTape: TapeEvent[];
  settlementLog: SettlementRecord[];
  deployedNodes: DeployedMinerNode[];
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  ticketPrefillPrice: number | null;
  setTicketPrefillPrice: (p: number | null) => void;
  deliveryModalKey: string | null;
  openDeliveryModal: (holdingKey: string) => void;
  closeDeliveryModal: () => void;
  placeClobOrder: (params: {
    marketId: string;
    tenor: Tenor;
    side: "BUY" | "SELL";
    orderType: "MARKET" | "LIMIT";
    price: number;
    quantity: number;
    intent: "HOLD" | "INSTANT_DELIVERY";
  }) => { ok: boolean; message: string; txHash?: string };
  cancelLimitOrder: (id: string) => void;
  resellHolding: (holdingKey: string, quantity?: number) => void;
  redeemHolding: (holdingKey: string, quantity: number) => {
    ok: boolean;
    txHash?: string;
    blockNumber?: number;
  };
  executeAutoTakerCall: (params: {
    marketId: string;
    promptTokens: number;
    outputTokens: number;
    useX402: boolean;
  }) => {
    costUsdc: number;
    feeUsdc: number;
    officialCostUsdc: number;
    openRouterCostUsdc: number;
    txHash: string;
    blockNumber: number;
    sweepMs: number;
    sampledAudit: boolean;
  };
  executeOtcBlock: (params: {
    marketId: string;
    tenor: Tenor;
    quantity: number;
    unitPrice: number;
    b20Kyc: boolean;
    zkHidden: boolean;
  }) => { ok: boolean; txHash?: string };
  deployMinerNode: (params: {
    gpuType: "A100" | "H100" | "H200";
    gpuCount: number;
    modelId: string;
    mode: "SELF_HOSTED" | "MANAGED_VAULT";
    estHourlyUsdc: number;
  }) => void;
}

const ExchangeContext = createContext<ExchangeContextValue | null>(null);

function nowClock(): string {
  return new Date().toISOString().slice(11, 19);
}

function modelShortLabel(marketId: string): string {
  return MARKETS.find((m) => m.id === marketId)?.shortLabel ?? marketId;
}

const INITIAL_HOLDINGS: ReceiptHolding[] = [
  {
    key: "QWEN3.8-1M:SPOT",
    marketId: "QWEN3.8-1M",
    symbol: "QWEN3.8-1M",
    tenor: "SPOT",
    quantity: 35,
    avgEntryPrice: 1.072,
    category: "token",
  },
  {
    key: "H200-HR:SPOT",
    marketId: "H200-HR",
    symbol: "H200-HR",
    tenor: "SPOT",
    quantity: 12,
    avgEntryPrice: 2.79,
    category: "gpu",
  },
];

const INITIAL_NODES: DeployedMinerNode[] = [
  {
    id: "h2t-hk-a100-01",
    gpuType: "A100",
    gpuCount: 1,
    modelId: "QWEN3.8-1M",
    mode: "MANAGED_VAULT",
    stakeUsdc: 500,
    estHourlyUsdc: 1.89,
    earnedUsdc: 42.68,
    activeLane: "Token mining, Qwen3.8 27B",
    uptimePct: 99.96,
    deployedAt: "09:14:06",
  },
];

const INITIAL_TAPE: TapeEvent[] = [
  { id: "t1", time: "14:21:08", marketId: "QWEN3.8-1M", price: 1.105, size: 12, side: "BUY", tag: "AUTO-TAKER" },
  { id: "t2", time: "14:21:05", marketId: "DS-V4.1-1M", price: 0.465, size: 65, side: "BUY", tag: "AUTO-TAKER" },
  { id: "t3", time: "14:20:59", marketId: "GLM-5.3-1M", price: 1.66, size: 18, side: "SELL", tag: "CLOB" },
  { id: "t4", time: "14:20:51", marketId: "KIMI-K3.1-1M", price: 5.82, size: 6, side: "BUY", tag: "REDEEM" },
  { id: "t5", time: "14:20:44", marketId: "H200-HR", price: 2.86, size: 24, side: "BUY", tag: "OTC" },
  { id: "t6", time: "14:20:39", marketId: "MINIMAX-M3.1-1M", price: 0.345, size: 90, side: "BUY", tag: "CLOB" },
];

export function ExchangeProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>("exchange");
  const [selectedMarketId, setSelectedMarketId] = useState<string>("QWEN3.8-1M");
  const [selectedTenor, setSelectedTenor] = useState<Tenor>("SPOT");
  const [baseBlock, setBaseBlock] = useState<number>(42_891_420);
  const [baseTimeMs, setBaseTimeMs] = useState<number>(1796050800000);
  const [drifts, setDrifts] = useState<Record<string, number>>({});
  const [usdcBalance, setUsdcBalance] = useState<number>(25_000);
  const [h2tStaker, setH2tStaker] = useState<boolean>(false);
  const [holdings, setHoldings] = useState<ReceiptHolding[]>(INITIAL_HOLDINGS);
  const [openOrders, setOpenOrders] = useState<OpenLimitOrder[]>([]);
  const [recentTape, setRecentTape] = useState<TapeEvent[]>(INITIAL_TAPE);
  const [deployedNodes, setDeployedNodes] = useState<DeployedMinerNode[]>(INITIAL_NODES);
  const [ticketPrefillPrice, setTicketPrefillPrice] = useState<number | null>(null);
  const [deliveryModalKey, setDeliveryModalKey] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [settlementLog, setSettlementLog] = useState<SettlementRecord[]>([
    {
      id: "init-1",
      txHash: "0x8a4f92c1d7e04b6a3f28e910bc4d721a9e60f3c8412b09a5c7e13d48b2f10c3e",
      blockNumber: 42_891_388,
      timestampMs: 1796050620000,
      type: "CLOB_BUY",
      summary: "35 QWEN3.8-1M Spot at $1.072, held as receipt",
      usdcDelta: -37.67,
      feeUsdc: 0.15,
      latencyMs: 194,
      auditBadge: "Base Denim 200ms block",
    },
    {
      id: "init-2",
      txHash: "0x3c91de7b52a10f8c44e9217a6b80d2f5e1a4c93872b0f61d4a8e2c59f71b8021",
      blockNumber: 42_891_402,
      timestampMs: 1796050708000,
      type: "CLOB_BUY",
      summary: "12 H200-HR Spot at $2.790, held as receipt",
      usdcDelta: -33.61,
      feeUsdc: 0.13,
      latencyMs: 188,
      auditBadge: "TEE-backed receipt",
    },
  ]);

  const takerFeeRate = h2tStaker ? 0.0015 : 0.004;

  // Seed rows carry fixed timestamps for a deterministic first render; once on the
  // client, rebase them to a few minutes before "now" so the ledger reads coherently.
  useEffect(() => {
    const now = Date.now();
    setSettlementLog((prev) =>
      prev.map((r) =>
        r.id === "init-1"
          ? { ...r, timestampMs: now - 252_000 }
          : r.id === "init-2"
          ? { ...r, timestampMs: now - 164_000 }
          : r
      )
    );
  }, []);

  const pushToast = useCallback((notice: Omit<ToastNotice, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...notice, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_DURATION_MS);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Base Denim 200ms canonical block simulator (+5 blocks/sec) & subtle live orderbook ticks
  useEffect(() => {
    const timer = setInterval(() => {
      setBaseBlock((b) => b + 5);
      setBaseTimeMs(Date.now());

      setDrifts((prev) => {
        const next = { ...prev };
        for (const m of MARKETS) {
          const cur = prev[m.id] ?? 0;
          const step = (Math.random() - 0.5) * 0.0045;
          next[m.id] = Math.max(-0.018, Math.min(0.018, cur + step));
        }
        return next;
      });

      // Stream tiny live USDC earnings to user's deployed miner nodes
      setDeployedNodes((nodes) =>
        nodes.map((n) => ({
          ...n,
          earnedUsdc: Number((n.earnedUsdc + (n.estHourlyUsdc * n.gpuCount) / 3600).toFixed(4)),
        }))
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Ambient live trade tape ticks (every 2.4s)
  useEffect(() => {
    const tapeTimer = setInterval(() => {
      const m = MARKETS[Math.floor(Math.random() * MARKETS.length)];
      const drift = (Math.random() - 0.5) * 0.01;
      const price = Number((m.spotPrice * (1 + drift)).toFixed(3));
      const tags: TapeEvent["tag"][] = ["CLOB", "AUTO-TAKER", "AUTO-TAKER", "REDEEM", "CLOB"];
      const tag = tags[Math.floor(Math.random() * tags.length)];
      const side: "BUY" | "SELL" = tag === "AUTO-TAKER" || tag === "REDEEM" ? "BUY" : Math.random() > 0.45 ? "BUY" : "SELL";
      const size = Math.round(3 + Math.random() * 38);
      setRecentTape((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          time: nowClock(),
          marketId: m.id,
          price,
          size,
          side,
          tag,
        },
        ...prev.slice(0, 19),
      ]);
    }, 2400);

    return () => clearInterval(tapeTimer);
  }, []);

  const selectedMarket = useMemo(
    () => MARKETS.find((m) => m.id === selectedMarketId) ?? MARKETS[0],
    [selectedMarketId]
  );

  const extraMinerAskByMarket = useMemo(() => {
    const map: Record<string, number> = {};
    for (const n of deployedNodes) {
      map[n.modelId] = (map[n.modelId] ?? 0) + n.gpuCount * 18;
    }
    return map;
  }, [deployedNodes]);

  const getOrderBookFor = useCallback(
    (marketId: string, tenor: Tenor = "SPOT"): OrderBookSnapshot => {
      const m = MARKETS.find((x) => x.id === marketId) ?? MARKETS[0];
      return buildOrderBook(m, tenor, drifts[m.id] ?? 0, extraMinerAskByMarket[m.id] ?? 0);
    },
    [drifts, extraMinerAskByMarket]
  );

  const getMarkPrice = useCallback(
    (marketId: string, tenor: Tenor = "SPOT"): number => {
      const m = MARKETS.find((x) => x.id === marketId) ?? MARKETS[0];
      return Number((getEffectivePrice(m, tenor) * (1 + (drifts[m.id] ?? 0))).toFixed(3));
    },
    [drifts]
  );

  const orderBook = useMemo(
    () => getOrderBookFor(selectedMarketId, selectedTenor),
    [getOrderBookFor, selectedMarketId, selectedTenor]
  );

  const addOrUpdateHolding = useCallback(
    (market: MarketSpec, tenor: Tenor, deltaQty: number, execPrice: number) => {
      const key = `${market.id}:${tenor}`;
      setHoldings((prev) => {
        const idx = prev.findIndex((h) => h.key === key);
        if (idx === -1) {
          if (deltaQty <= 0) return prev;
          return [
            {
              key,
              marketId: market.id,
              symbol: market.symbol,
              tenor,
              quantity: Number(deltaQty.toFixed(2)),
              avgEntryPrice: execPrice,
              category: market.category,
            },
            ...prev,
          ];
        }
        const cur = prev[idx];
        const nextQty = Number((cur.quantity + deltaQty).toFixed(2));
        if (nextQty <= 0.001) {
          return prev.filter((h) => h.key !== key);
        }
        const nextAvg =
          deltaQty > 0
            ? (cur.quantity * cur.avgEntryPrice + deltaQty * execPrice) / nextQty
            : cur.avgEntryPrice;
        const copy = [...prev];
        copy[idx] = { ...cur, quantity: nextQty, avgEntryPrice: Number(nextAvg.toFixed(4)) };
        return copy;
      });
    },
    []
  );

  const placeClobOrder: ExchangeContextValue["placeClobOrder"] = useCallback(
    ({ marketId, tenor, side, orderType, price, quantity, intent }) => {
      const market = MARKETS.find((m) => m.id === marketId) ?? MARKETS[0];
      const book = getOrderBookFor(marketId, tenor);
      if (quantity <= 0 || !Number.isFinite(quantity)) {
        return { ok: false, message: "Enter a valid quantity." };
      }

      const bestAsk = book.asks[0].price;
      const bestBid = book.bids[0].price;
      const isMarketable =
        orderType === "MARKET" ||
        (side === "BUY" && price >= bestAsk) ||
        (side === "SELL" && price <= bestBid);

      const execPrice =
        orderType === "MARKET"
          ? side === "BUY"
            ? bestAsk
            : bestBid
          : price;

      const grossUsdc = execPrice * quantity;
      const feeUsdc = isMarketable ? grossUsdc * takerFeeRate : 0;

      const tenorText = TENOR_LABEL[tenor];

      if (side === "BUY") {
        if (grossUsdc + feeUsdc > usdcBalance) {
          pushToast({
            title: "Insufficient USDC",
            description: `This order needs ${formatUsd(grossUsdc + feeUsdc)} USDC.`,
            variant: "warning",
          });
          return { ok: false, message: "Insufficient Base USDC balance." };
        }
      } else {
        const key = `${marketId}:${tenor}`;
        const held = holdings.find((h) => h.key === key);
        if (!held || held.quantity < quantity) {
          pushToast({
            title: "Not enough receipts",
            description: `You hold ${held?.quantity ?? 0} ${market.symbol} ${tenorText}.`,
            variant: "warning",
          });
          return { ok: false, message: "Not enough receipts held to sell." };
        }
      }

      // Non-marketable limit order -> rest on book
      if (!isMarketable) {
        const id = `ORD-${Date.now().toString().slice(-6)}`;
        setOpenOrders((prev) => [
          {
            id,
            marketId,
            symbol: market.symbol,
            tenor,
            side,
            price,
            quantity,
            intent,
            createdAt: nowClock(),
          },
          ...prev,
        ]);
        pushToast({
          title: `Limit ${side === "BUY" ? "buy" : "sell"} resting on the book`,
          description: `${quantity} ${market.symbol} ${tenorText} at ${formatPrice(price)}, 0% maker fee.`,
          variant: "info",
        });
        return { ok: true, message: "Limit order posted to CLOB." };
      }

      // Immediate fill -> Base Denim 200ms settlement
      const txHash = generateBaseTxHash();
      const nextBlock = baseBlock + 1;

      if (side === "BUY") {
        setUsdcBalance((b) => Number((b - (grossUsdc + feeUsdc)).toFixed(2)));
        if (intent === "HOLD") {
          addOrUpdateHolding(market, tenor, quantity, execPrice);
        }
        setRecentTape((prev) => [
          {
            id: txHash,
            time: nowClock(),
            marketId,
            price: execPrice,
            size: quantity,
            side: "BUY",
            tag: intent === "INSTANT_DELIVERY" ? "REDEEM" : "CLOB",
          },
          ...prev.slice(0, 19),
        ]);
        setSettlementLog((prev) => [
          {
            id: txHash,
            txHash,
            blockNumber: nextBlock,
            timestampMs: Date.now(),
            type: intent === "INSTANT_DELIVERY" ? "REDEEM_DELIVERY" : "CLOB_BUY",
            summary:
              intent === "INSTANT_DELIVERY"
                ? `${quantity} ${market.symbol} ${tenorText} at ${formatPrice(execPrice)}, burned on fill`
                : `${quantity} ${market.symbol} ${tenorText} at ${formatPrice(execPrice)}, held as receipt`,
            usdcDelta: -(grossUsdc + feeUsdc),
            feeUsdc,
            latencyMs: 186 + Math.floor(Math.random() * 14),
            auditBadge: intent === "INSTANT_DELIVERY" ? "2% logit audit active" : "ERC-20 receipt minted",
          },
          ...prev.slice(0, 24),
        ]);
        pushToast({
          title:
            intent === "INSTANT_DELIVERY"
              ? `Bought and delivered ${quantity} ${market.symbol}`
              : `Filled ${quantity} ${market.symbol}`,
          description:
            intent === "INSTANT_DELIVERY"
              ? `Burned on fill for instant ${market.category === "token" ? "API quota" : "GPU lease"}. Fee ${formatUsd(feeUsdc, 3)}.`
              : `Receipt minted at ${formatPrice(execPrice)}. Hold or resell it anytime without consuming GPUs.`,
          txHash,
          variant: "success",
        });
      } else {
        const netProceeds = grossUsdc - feeUsdc;
        setUsdcBalance((b) => Number((b + netProceeds).toFixed(2)));
        addOrUpdateHolding(market, tenor, -quantity, execPrice);
        setRecentTape((prev) => [
          {
            id: txHash,
            time: nowClock(),
            marketId,
            price: execPrice,
            size: quantity,
            side: "SELL",
            tag: "CLOB",
          },
          ...prev.slice(0, 19),
        ]);
        setSettlementLog((prev) => [
          {
            id: txHash,
            txHash,
            blockNumber: nextBlock,
            timestampMs: Date.now(),
            type: "CLOB_RESELL",
            summary: `${quantity} ${market.symbol} ${tenorText} at ${formatPrice(execPrice)}, no delivery`,
            usdcDelta: netProceeds,
            feeUsdc,
            latencyMs: 182 + Math.floor(Math.random() * 16),
            auditBadge: "Secondary CLOB exit",
          },
          ...prev.slice(0, 24),
        ]);
        pushToast({
          title: `Resold ${quantity} ${market.symbol}`,
          description: `Received ${formatUsd(netProceeds)} USDC. No GPU capacity was consumed.`,
          txHash,
          variant: "success",
        });
      }

      return { ok: true, message: "Executed on Base Denim.", txHash };
    },
    [
      addOrUpdateHolding,
      baseBlock,
      getOrderBookFor,
      holdings,
      pushToast,
      takerFeeRate,
      usdcBalance,
    ]
  );

  const cancelLimitOrder = useCallback(
    (id: string) => {
      setOpenOrders((prev) => prev.filter((o) => o.id !== id));
      pushToast({
        title: "Limit order canceled",
        description: `${id} was removed from the book.`,
        variant: "info",
      });
    },
    [pushToast]
  );

  const resellHolding = useCallback(
    (holdingKey: string, qtyOverride?: number) => {
      const held = holdings.find((h) => h.key === holdingKey);
      if (!held) return;
      const qty = qtyOverride ?? held.quantity;
      const book = getOrderBookFor(held.marketId, held.tenor);
      placeClobOrder({
        marketId: held.marketId,
        tenor: held.tenor,
        side: "SELL",
        orderType: "MARKET",
        price: book.bids[0].price,
        quantity: qty,
        intent: "HOLD",
      });
    },
    [getOrderBookFor, holdings, placeClobOrder]
  );

  const redeemHolding = useCallback(
    (holdingKey: string, quantity: number) => {
      const held = holdings.find((h) => h.key === holdingKey);
      if (!held || quantity <= 0 || quantity > held.quantity) {
        return { ok: false };
      }
      const market = MARKETS.find((m) => m.id === held.marketId) ?? MARKETS[0];
      const txHash = generateBaseTxHash();
      const nextBlock = baseBlock + 1;

      addOrUpdateHolding(market, held.tenor, -quantity, held.avgEntryPrice);
      setRecentTape((prev) => [
        {
          id: txHash,
          time: nowClock(),
          marketId: market.id,
          price: getMarkPrice(market.id, held.tenor),
          size: quantity,
          side: "BUY",
          tag: "REDEEM",
        },
        ...prev.slice(0, 19),
      ]);
      setSettlementLog((prev) => [
        {
          id: txHash,
          txHash,
          blockNumber: nextBlock,
          timestampMs: Date.now(),
          type: "REDEEM_DELIVERY",
          summary: `${quantity} ${market.symbol} ${TENOR_LABEL[held.tenor]} burned for ${market.category === "token" ? "API quota" : "a GPU lease"}`,
          usdcDelta: 0,
          feeUsdc: 0,
          latencyMs: 191,
          auditBadge: market.teeAvailable ? "NVIDIA TEE + 2% logit audit" : "2% proof of sampling",
        },
        ...prev.slice(0, 24),
      ]);
      pushToast({
        title: `Delivery activated for ${quantity} ${market.symbol}`,
        description: "Receipt burned on Base Denim. The streaming route is provisioned.",
        txHash,
        variant: "success",
      });

      return { ok: true, txHash, blockNumber: nextBlock };
    },
    [addOrUpdateHolding, baseBlock, getMarkPrice, holdings, pushToast]
  );

  const executeAutoTakerCall: ExchangeContextValue["executeAutoTakerCall"] = useCallback(
    ({ marketId, promptTokens, outputTokens, useX402 }) => {
      const market = MARKETS.find((m) => m.id === marketId) ?? MARKETS[0];
      const book = getOrderBookFor(marketId, "SPOT");
      const outPrice = book.asks[0].price;
      const inPrice = market.inputTokenPrice ?? 0.1;

      const rawComputeCost =
        (promptTokens / 1_000_000) * inPrice + (outputTokens / 1_000_000) * outPrice;
      const feeUsdc = rawComputeCost * takerFeeRate;
      const costUsdc = rawComputeCost + feeUsdc;

      const officialCostUsdc =
        (promptTokens / 1_000_000) * (inPrice * 4.25) +
        (outputTokens / 1_000_000) * market.officialPrice;
      const openRouterCostUsdc =
        ((promptTokens / 1_000_000) * (inPrice * 1.4) +
          (outputTokens / 1_000_000) * (market.openRouterPrice ?? market.officialPrice * 0.8));

      const txHash = generateBaseTxHash();
      const nextBlock = baseBlock + 1;
      const sweepMs = 31 + Math.floor(Math.random() * 16);
      const sampledAudit = Math.random() < 0.35; // highlight audit visibility in demo

      setUsdcBalance((b) => Number((b - costUsdc).toFixed(4)));
      setRecentTape((prev) => [
        {
          id: txHash,
          time: nowClock(),
          marketId: market.id,
          price: outPrice,
          size: Number(((promptTokens + outputTokens) / 100_000).toFixed(1)),
          side: "BUY",
          tag: "AUTO-TAKER",
        },
        ...prev.slice(0, 19),
      ]);
      setSettlementLog((prev) => [
        {
          id: txHash,
          txHash,
          blockNumber: nextBlock,
          timestampMs: Date.now(),
          type: "AUTO_TAKER_X402",
          summary: `${market.symbol} via ${useX402 ? "HTTP x402" : "OpenAI SDK"}, ${promptTokens} in / ${outputTokens} out tokens`,
          usdcDelta: -costUsdc,
          feeUsdc,
          latencyMs: sweepMs + 160,
          auditBadge: sampledAudit ? "2% sampled, logits match" : "TEE-attested node",
        },
        ...prev.slice(0, 24),
      ]);

      return {
        costUsdc,
        feeUsdc,
        officialCostUsdc,
        openRouterCostUsdc,
        txHash,
        blockNumber: nextBlock,
        sweepMs,
        sampledAudit,
      };
    },
    [baseBlock, getOrderBookFor, takerFeeRate]
  );

  const executeOtcBlock: ExchangeContextValue["executeOtcBlock"] = useCallback(
    ({ marketId, tenor, quantity, unitPrice, b20Kyc, zkHidden }) => {
      const market = MARKETS.find((m) => m.id === marketId) ?? MARKETS[0];
      const gross = quantity * unitPrice;
      const otcFee = gross * 0.001; // 0.10% institutional OTC fee
      if (gross + otcFee > usdcBalance) {
        pushToast({
          title: "Insufficient USDC for this block",
          description: `The block requires ${formatUsd(gross + otcFee)} USDC.`,
          variant: "warning",
        });
        return { ok: false };
      }

      const txHash = generateBaseTxHash();
      const nextBlock = baseBlock + 1;
      setUsdcBalance((b) => Number((b - (gross + otcFee)).toFixed(2)));
      addOrUpdateHolding(market, tenor, quantity, unitPrice);
      setRecentTape((prev) => [
        {
          id: txHash,
          time: nowClock(),
          marketId,
          price: unitPrice,
          size: quantity,
          side: "BUY",
          tag: "OTC",
        },
        ...prev.slice(0, 19),
      ]);
      setSettlementLog((prev) => [
        {
          id: txHash,
          txHash,
          blockNumber: nextBlock,
          timestampMs: Date.now(),
          type: "OTC_BLOCK",
          summary: `${quantity.toLocaleString("en-US")} ${market.symbol} ${TENOR_LABEL[tenor]} at ${formatPrice(unitPrice)} from GPU Vaults`,
          usdcDelta: -(gross + otcFee),
          feeUsdc: otcFee,
          latencyMs: 196,
          auditBadge: `${b20Kyc ? "B20 KYC pool" : "Open pool"}${zkHidden ? ", ZK hidden" : ""}`,
        },
        ...prev.slice(0, 24),
      ]);
      pushToast({
        title: "OTC block executed",
        description: `${quantity.toLocaleString("en-US")} ${market.symbol} ${TENOR_LABEL[tenor]} added to your receipts at zero slippage.`,
        txHash,
        variant: "success",
      });
      return { ok: true, txHash };
    },
    [addOrUpdateHolding, baseBlock, pushToast, usdcBalance]
  );

  const deployMinerNode: ExchangeContextValue["deployMinerNode"] = useCallback(
    ({ gpuType, gpuCount, modelId, mode, estHourlyUsdc }) => {
      const stakeUsdc = gpuCount * 500;
      if (stakeUsdc > usdcBalance) {
        pushToast({
          title: "Insufficient USDC for the slashing bond",
          description: `Requires ${formatUsd(stakeUsdc, 0)} USDC ($500 per GPU).`,
          variant: "warning",
        });
        return;
      }
      const txHash = generateBaseTxHash();
      const nodeId = `h2t-${gpuType.toLowerCase()}-${Math.floor(10 + Math.random() * 89)}`;
      setUsdcBalance((b) => Number((b - stakeUsdc).toFixed(2)));
      setDeployedNodes((prev) => [
        {
          id: nodeId,
          gpuType,
          gpuCount,
          modelId,
          mode,
          stakeUsdc,
          estHourlyUsdc,
          earnedUsdc: 0,
          activeLane:
            mode === "MANAGED_VAULT"
              ? `Auto-switch, ${modelShortLabel(modelId)} + OTC`
              : `Direct CLOB ask, ${modelShortLabel(modelId)}`,
          uptimePct: 100,
          deployedAt: nowClock(),
        },
        ...prev,
      ]);
      setSettlementLog((prev) => [
        {
          id: txHash,
          txHash,
          blockNumber: baseBlock + 1,
          timestampMs: Date.now(),
          type: "MINER_DEPLOY",
          summary: `${gpuCount}x ${gpuType} node ${nodeId}, ${mode === "MANAGED_VAULT" ? "Managed Vault" : "self-hosted"}`,
          usdcDelta: -stakeUsdc,
          feeUsdc: 0,
          latencyMs: 195,
          auditBadge: "vLLM SLA probe passed",
        },
        ...prev.slice(0, 24),
      ]);
      pushToast({
        title: `Node ${nodeId} is live`,
        description: `${gpuCount}x ${gpuType} bonded with ${formatUsd(stakeUsdc, 0)} USDC. Streaming USDC yield now.`,
        txHash,
        variant: "success",
      });
    },
    [baseBlock, pushToast, usdcBalance]
  );

  const value: ExchangeContextValue = {
    activeTab,
    setActiveTab,
    selectedMarketId,
    setSelectedMarketId,
    selectedMarket,
    selectedTenor,
    setSelectedTenor,
    orderBook,
    getOrderBookFor,
    getMarkPrice,
    baseBlock,
    baseTimeMs,
    usdcBalance,
    h2tStaker,
    setH2tStaker,
    takerFeeRate,
    holdings,
    openOrders,
    recentTape,
    settlementLog,
    deployedNodes,
    toasts,
    dismissToast,
    ticketPrefillPrice,
    setTicketPrefillPrice,
    deliveryModalKey,
    openDeliveryModal: (k) => setDeliveryModalKey(k),
    closeDeliveryModal: () => setDeliveryModalKey(null),
    placeClobOrder,
    cancelLimitOrder,
    resellHolding,
    redeemHolding,
    executeAutoTakerCall,
    executeOtcBlock,
    deployMinerNode,
  };

  return <ExchangeContext.Provider value={value}>{children}</ExchangeContext.Provider>;
}

export function useExchange() {
  const ctx = useContext(ExchangeContext);
  if (!ctx) throw new Error("useExchange must be used within ExchangeProvider");
  return ctx;
}
