export type MarketCategory = "token" | "gpu";
export type Tenor = "SPOT" | "30D" | "90D";

export interface MarketSpec {
  id: string;
  symbol: string;
  shortLabel: string;
  name: string;
  providerFamily: string;
  releaseInfo: string;
  category: MarketCategory;
  unitLabel: string;
  shortUnit: string;
  description: string;
  slaGrade: string;
  teeAvailable: boolean;
  spotPrice: number; // USD per 1M output tokens OR per GPU-hr
  inputTokenPrice?: number; // USD per 1M input tokens (for LLM markets)
  officialPrice: number; // Official vendor API or hyperscaler peak
  openRouterPrice?: number; // OpenRouter live weighted avg or neocloud median
  cloudBackstopCeiling: number; // Cloud Spot Backstop ceiling price
  change24hPct: number;
  volume24hUsd: number;
  openInterestUnits: number;
  activeGpus: number;
  avgTtftMs: number;
  throughputTokSec?: number;
  vendorDispersionLabel: string;
  tenorMultipliers: Record<Tenor, number>;
  samplePrompt: string;
  sampleResponse: string;
}

export interface OrderBookLevel {
  price: number;
  size: number;
  total: number;
  source: "MINER" | "VAULT" | "MM" | "CLOUD_BACKSTOP";
  nodeCount: number;
}

export interface OrderBookSnapshot {
  asks: OrderBookLevel[]; // sorted ascending (best ask at index 0)
  bids: OrderBookLevel[]; // sorted descending (best bid at index 0)
  midPrice: number;
  spread: number;
  spreadBps: number;
}

export interface PricePoint {
  time: string;
  h2t: number;
  official: number;
  aggregator: number;
}

export const MARKETS: MarketSpec[] = [
  {
    id: "QWEN3.8-1M",
    symbol: "QWEN3.8-1M",
    shortLabel: "Qwen3.8 27B",
    name: "Alibaba Qwen3.8 27B",
    providerFamily: "Alibaba Qwen",
    releaseInfo: "Aug 2026, 27B dense, 1M ctx",
    category: "token",
    unitLabel: "1M output tokens",
    shortUnit: "1M tok",
    description:
      "Dense 27B open-weight model (~27 GB in FP8) that fits cleanly on a single A100 or H100 80GB card. OpenRouter output pricing spans $1.05 to $3.20/1M across 24 providers.",
    slaGrade: "FP8/BF16, TTFT ≤1.5s, ≥40 tok/s",
    teeAvailable: true,
    spotPrice: 1.1,
    inputTokenPrice: 0.1,
    officialPrice: 2.55,
    openRouterPrice: 2.07,
    cloudBackstopCeiling: 1.48,
    change24hPct: -3.8,
    volume24hUsd: 4_820_000,
    openInterestUnits: 1_940_000,
    activeGpus: 214,
    avgTtftMs: 360,
    throughputTokSec: 500,
    vendorDispersionLabel: "OpenRouter range $1.05 to $3.20/1M across 24 providers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.94, "90D": 0.86 },
    samplePrompt:
      "Explain in three concise points why a unified Trade-or-Deliver CLOB cuts inference cost compared to static API aggregators.",
    sampleResponse:
      "1. Live marginal clearing: Independent vLLM miners compete directly on a central orderbook instead of posting static markups, compressing $1.05-$3.20/1M vendor dispersion down to marginal GPU and power cost ($1.10/1M vs $2.55 official).\n\n2. Shared financial and physical depth: Traders and AI teams can hold and resell standardized QWEN3.8-1M receipts without burning GPU capacity, keeping bid-ask spreads tight while preserving 1:1 on-demand redemption.\n\n3. Sub-50ms Auto-Taker on Base Denim: Developers call one OpenAI-compatible or HTTP x402 endpoint with a 0.40% USDC taker fee instead of a 5.5% credit-card aggregator toll.",
  },
  {
    id: "DS-V4.1-1M",
    symbol: "DS-V4.1-1M",
    shortLabel: "DeepSeek V4.1",
    name: "DeepSeek V4.1 Flash",
    providerFamily: "DeepSeek",
    releaseInfo: "Sep 2026, 552B MoE (16B active), 1M ctx",
    category: "token",
    unitLabel: "1M output tokens",
    shortUnit: "1M tok",
    description:
      "High-volume 552B sparse MoE model (8B input / 16B output active parameters) served on bonded H100/H200 clusters with NVIDIA TEE attestation. OpenRouter spans $0.34 to $1.80/1M across 28 providers.",
    slaGrade: "FP8 MoE, TTFT ≤1.2s, ≥65 tok/s",
    teeAvailable: true,
    spotPrice: 0.46,
    inputTokenPrice: 0.04,
    officialPrice: 1.2,
    openRouterPrice: 0.71,
    cloudBackstopCeiling: 0.68,
    change24hPct: 2.4,
    volume24hUsd: 8_940_000,
    openInterestUnits: 4_280_000,
    activeGpus: 248,
    avgTtftMs: 310,
    throughputTokSec: 740,
    vendorDispersionLabel: "OpenRouter range $0.34 to $1.80/1M across 28 providers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.95, "90D": 0.88 },
    samplePrompt:
      "Outline a compact Solidity interface for redeeming ERC-20 compute receipts on Base Denim using BaseTime millisecond timestamps.",
    sampleResponse:
      "// SPDX-License-Identifier: MIT\ninterface IComputeReceiptVault {\n  // Base Denim BaseTime predeploy: 0x4200000000000000000000000000000000000030\n  function redeemForDelivery(bytes32 modelId, uint256 receiptAmount, uint64 maxTtftMs) external returns (bytes32 sessionId);\n  function settleBatch(bytes32 merkleRoot, uint256 totalUsdcPayout, uint64 settledAtMs) external;\n  function slashMiner(address miner, bytes32 logitFraudProof) external;\n}\n// Settled natively in 200ms Base Denim canonical blocks with zero preconfirmation reorg risk.",
  },
  {
    id: "GLM-5.3-1M",
    symbol: "GLM-5.3-1M",
    shortLabel: "GLM 5.3",
    name: "Z.ai GLM 5.3",
    providerFamily: "Z.ai",
    releaseInfo: "Aug 2026, flagship open weights, 1M ctx",
    category: "token",
    unitLabel: "1M output tokens",
    shortUnit: "1M tok",
    description:
      "Flagship open-weight reasoning and coding model widely deployed across 36 OpenRouter endpoints, where output pricing varies 5x from $1.32 to $6.60/1M (official Z.ai $4.40/1M).",
    slaGrade: "FP8/BF16, TTFT ≤1.4s, ≥50 tok/s",
    teeAvailable: true,
    spotPrice: 1.65,
    inputTokenPrice: 0.14,
    officialPrice: 4.4,
    openRouterPrice: 2.88,
    cloudBackstopCeiling: 2.25,
    change24hPct: -1.9,
    volume24hUsd: 6_410_000,
    openInterestUnits: 2_310_000,
    activeGpus: 192,
    avgTtftMs: 410,
    throughputTokSec: 540,
    vendorDispersionLabel: "OpenRouter range $1.32 to $6.60/1M across 36 providers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.94, "90D": 0.87 },
    samplePrompt:
      "Why does 5x output price dispersion on flagship open models create natural supply for Managed GPU Vaults?",
    sampleResponse:
      "1. Arbitrageable markup gap: Official and fast-tier endpoints charge $4.40 to $6.60/1M output tokens while optimized H100/H200 FP8 clusters clear profitably near $1.65/1M.\n\n2. Automated yield routing: Managed GPU Vaults monitor real-time Tokenrate across GLM 5.3, DeepSeek V4.1 Flash, and Qwen3.8 27B, shifting cards automatically to whichever model pays the highest net USDC per GPU-hour.\n\n3. Verifiable quality floor: 2% optimistic logit sampling plus NVIDIA TEE attestation ensures miners cannot swap in smaller quantized checkpoints.",
  },
  {
    id: "KIMI-K3.1-1M",
    symbol: "KIMI-K3.1-1M",
    shortLabel: "Kimi K3.1 Pro",
    name: "MoonshotAI Kimi K3.1 Pro",
    providerFamily: "MoonshotAI",
    releaseInfo: "Oct 2026, frontier open reasoning, 1M ctx",
    category: "token",
    unitLabel: "1M output tokens",
    shortUnit: "1M tok",
    description:
      "Frontier long-horizon open-weight reasoning model running on bonded multi-GPU H200 clusters. OpenRouter output rates span $6.20 to $23.00/1M across 24 providers (Moonshot official $10.00/1M).",
    slaGrade: "H200 FP8 TEE, TTFT ≤1.8s, ≥45 tok/s",
    teeAvailable: true,
    spotPrice: 5.8,
    inputTokenPrice: 0.28,
    officialPrice: 10.0,
    openRouterPrice: 9.86,
    cloudBackstopCeiling: 7.4,
    change24hPct: 4.1,
    volume24hUsd: 5_280_000,
    openInterestUnits: 920_000,
    activeGpus: 136,
    avgTtftMs: 520,
    throughputTokSec: 390,
    vendorDispersionLabel: "OpenRouter range $6.20 to $23.00/1M across 24 providers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.95, "90D": 0.89 },
    samplePrompt:
      "How do AI research labs hedge frontier reasoning inference spikes using 30D and 90D forward compute receipts?",
    sampleResponse:
      "1. Lock forward unit cost: Purchasing 30D or 90D KIMI-K3.1-1M receipts fixes output cost at an 5% to 11% forward discount against spot demand spikes.\n\n2. Preserve capital flexibility: Because receipts remain standard ERC-20 instruments on the unified CLOB, unused capacity can be resold back into USDC at any time with zero sunk-cost lock-in.\n\n3. Guaranteed physical backstop: If spot cluster availability tightens during launch week, the Cloud Spot Backstop caps delivery clearing at $7.40/1M.",
  },
  {
    id: "MINIMAX-M3.1-1M",
    symbol: "MINIMAX-M3.1-1M",
    shortLabel: "MiniMax M3.1",
    name: "MiniMax M3.1 Flash",
    providerFamily: "MiniMax",
    releaseInfo: "Oct 2026, 428B MoE (23B active), 1M ctx",
    category: "token",
    unitLabel: "1M output tokens",
    shortUnit: "1M tok",
    description:
      "Ultra-fast 428B MoE (23B active) agentic model built for autonomous x402 workflows. OpenRouter output pricing spans $0.30 to $1.20/1M across 11 providers ($0.56/1M weighted average).",
    slaGrade: "FP8 agent tier, TTFT ≤0.8s, ≥90 tok/s",
    teeAvailable: true,
    spotPrice: 0.34,
    inputTokenPrice: 0.05,
    officialPrice: 0.6,
    openRouterPrice: 0.56,
    cloudBackstopCeiling: 0.48,
    change24hPct: -1.2,
    volume24hUsd: 3_640_000,
    openInterestUnits: 3_510_000,
    activeGpus: 162,
    avgTtftMs: 240,
    throughputTokSec: 860,
    vendorDispersionLabel: "OpenRouter range $0.30 to $1.20/1M across 11 providers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.93, "90D": 0.85 },
    samplePrompt:
      "Explain how an autonomous software agent pays for MiniMax M3.1 Flash inference using HTTP x402 without a corporate credit card.",
    sampleResponse:
      "Autonomous agents attach a signed HTTP 402 (x402) Base USDC payment header to each completion call. Hash2Token's Auto-Taker verifies the signature, sweeps the lowest live CLOB ask in under 50ms, routes the request to a bonded vLLM miner, and settles micro-USDC in a 200ms Base Denim block with a 0.40% protocol fee.",
  },
  {
    id: "H200-HR",
    symbol: "H200-HR",
    shortLabel: "H200",
    name: "NVIDIA H200 SXM (141GB)",
    providerFamily: "Physical GPU",
    releaseInfo: "141GB HBM3e, NVLink, TEE verified",
    category: "gpu",
    unitLabel: "1 standardized GPU-hr",
    shortUnit: "GPU-hr",
    description:
      "Tier-1 141GB HBM3e bare-metal and container compute receipt backed by NVIDIA Confidential Computing hardware TEE attestation.",
    slaGrade: "H200-SXM-T1, 141GB HBM3e, TEE verified",
    teeAvailable: true,
    spotPrice: 2.85,
    officialPrice: 10.6,
    openRouterPrice: 5.29,
    cloudBackstopCeiling: 3.65,
    change24hPct: 3.4,
    volume24hUsd: 6_120_000,
    openInterestUnits: 485_000,
    activeGpus: 96,
    avgTtftMs: 120,
    vendorDispersionLabel: "Cloud rates span $2.45 to $10.60/hr across neoclouds and hyperscalers",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.97, "90D": 0.92 },
    samplePrompt: "Provision 1x H200-SXM-T1 container lease (CUDA 12.8 + vLLM 0.11).",
    sampleResponse:
      "Container Lease Active: ssh root@t1-sgp-09.h2t.network -p 22042 | NVIDIA H200 141GB HBM3e | Confidential Computing TEE Attestation Verified (SHA-256: 8a3f...91c2).",
  },
  {
    id: "H100-HR",
    symbol: "H100-HR",
    shortLabel: "H100",
    name: "NVIDIA H100 SXM (80GB)",
    providerFamily: "Physical GPU",
    releaseInfo: "80GB HBM3, FP8 native, TEE optional",
    category: "gpu",
    unitLabel: "1 standardized GPU-hr",
    shortUnit: "GPU-hr",
    description:
      "Benchmark AI training and FP8 inference compute receipt. Replaces fragmented $2.69 to $12.29/hr cloud pricing with live spot and forward price discovery.",
    slaGrade: "H100-SXM-T1, 80GB HBM3, FP8 native",
    teeAvailable: true,
    spotPrice: 2.18,
    officialPrice: 12.29,
    openRouterPrice: 4.97,
    cloudBackstopCeiling: 2.75,
    change24hPct: -0.9,
    volume24hUsd: 5_440_000,
    openInterestUnits: 612_000,
    activeGpus: 164,
    avgTtftMs: 140,
    vendorDispersionLabel: "Cloud rates span $1.75 spot to $12.29/hr hyperscaler peak",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.96, "90D": 0.91 },
    samplePrompt: "Provision 1x H100-SXM-T1 instance for FP8 vLLM serving.",
    sampleResponse:
      "Instance Active: ssh root@h100-hk-14.h2t.network -p 22018 | NVIDIA H100 80GB HBM3 | Base Denim Escrow Lease metered via BaseTime millisecond clock.",
  },
  {
    id: "A100-HR",
    symbol: "A100-HR",
    shortLabel: "A100",
    name: "NVIDIA A100 80GB PCIe/SXM",
    providerFamily: "Physical GPU",
    releaseInfo: "80GB HBM2e, 99.9% SLA",
    category: "gpu",
    unitLabel: "1 standardized GPU-hr",
    shortUnit: "GPU-hr",
    description:
      "High-margin workhorse GPU for dense open-weight inference and fine-tuning. Managed Vaults shift A100 cards into token mining whenever Tokenrate beats raw GPU-hr.",
    slaGrade: "A100-80G-STD, 80GB HBM2e, 99.9% SLA",
    teeAvailable: false,
    spotPrice: 1.18,
    officialPrice: 5.07,
    openRouterPrice: 2.75,
    cloudBackstopCeiling: 1.55,
    change24hPct: 1.2,
    volume24hUsd: 2_210_000,
    openInterestUnits: 390_000,
    activeGpus: 280,
    avgTtftMs: 165,
    vendorDispersionLabel: "Cloud rates span $1.21 to $5.07/hr across 72 public listings",
    tenorMultipliers: { SPOT: 1.0, "30D": 0.95, "90D": 0.89 },
    samplePrompt: "Provision 1x A100-80G-STD node for batch inference.",
    sampleResponse:
      "Instance Active: ssh root@a100-eu-31.h2t.network -p 22091 | NVIDIA A100 80GB | Bonded 500 USDC Miner Collateral Verified.",
  },
];

export const TENORS: Tenor[] = ["SPOT", "30D", "90D"];

export const TENOR_LABEL: Record<Tenor, string> = {
  SPOT: "Spot",
  "30D": "30D fwd",
  "90D": "90D fwd",
};

export function getEffectivePrice(market: MarketSpec, tenor: Tenor): number {
  return Number((market.spotPrice * market.tenorMultipliers[tenor]).toFixed(3));
}

export function getTickSize(price: number): number {
  return price >= 4 ? 0.02 : price >= 1.5 ? 0.01 : 0.005;
}

export function buildOrderBook(
  market: MarketSpec,
  tenor: Tenor,
  drift = 0,
  extraMinerAskSize = 0
): OrderBookSnapshot {
  const baseMid = Number((getEffectivePrice(market, tenor) * (1 + drift)).toFixed(3));
  const tick = getTickSize(baseMid);
  const levels = 7;

  const asks: OrderBookLevel[] = [];
  let askCum = 0;
  for (let i = 0; i < levels; i++) {
    const isBackstop = i === levels - 1;
    const price = isBackstop
      ? Number((market.cloudBackstopCeiling * market.tenorMultipliers[tenor]).toFixed(3))
      : Number((baseMid + tick * (i + 1)).toFixed(3));
    const seed = ((i * 37 + market.symbol.length * 13) % 19) + 6;
    const baseSize = isBackstop
      ? 2500
      : Math.round(
          (seed * 14 + (i === 0 ? extraMinerAskSize : 0)) *
            (market.category === "token" ? 1 : 0.6)
        );
    askCum += baseSize;
    const source: OrderBookLevel["source"] = isBackstop
      ? "CLOUD_BACKSTOP"
      : i % 3 === 0
      ? "MINER"
      : i % 3 === 1
      ? "VAULT"
      : "MM";
    asks.push({
      price,
      size: baseSize,
      total: askCum,
      source,
      nodeCount: isBackstop ? 99 : 3 + ((i * 5) % 14),
    });
  }

  const bids: OrderBookLevel[] = [];
  let bidCum = 0;
  for (let i = 0; i < levels; i++) {
    const price = Number(Math.max(0.05, baseMid - tick * (i + 1)).toFixed(3));
    const seed = ((i * 29 + market.symbol.length * 17) % 17) + 8;
    const size = Math.round(seed * 15 * (market.category === "token" ? 1 : 0.6));
    bidCum += size;
    const source: OrderBookLevel["source"] = i % 2 === 0 ? "MM" : "VAULT";
    bids.push({
      price,
      size,
      total: bidCum,
      source,
      nodeCount: 2 + ((i * 3) % 11),
    });
  }

  const bestAsk = asks[0].price;
  const bestBid = bids[0].price;
  const spread = Number((bestAsk - bestBid).toFixed(4));
  const midPrice = Number(((bestAsk + bestBid) / 2).toFixed(3));
  const spreadBps = Math.round((spread / midPrice) * 10000);

  return { asks, bids, midPrice, spread, spreadBps };
}

export function buildPriceHistory(market: MarketSpec, tenor: Tenor): PricePoint[] {
  const target = getEffectivePrice(market, tenor);
  const official = market.officialPrice;
  const aggregator =
    market.openRouterPrice ?? Number((market.officialPrice * 0.65).toFixed(2));
  const points: PricePoint[] = [];
  const labels = [
    "00:00",
    "02:00",
    "04:00",
    "06:00",
    "08:00",
    "10:00",
    "12:00",
    "14:00",
    "16:00",
    "18:00",
    "20:00",
    "22:00",
    "Now",
  ];
  const wave = [
    0.055, 0.042, 0.048, 0.028, 0.015, 0.022, 0.006, -0.008, -0.015, -0.007, -0.011, -0.003,
    0,
  ];
  for (let i = 0; i < labels.length; i++) {
    points.push({
      time: labels[i],
      h2t: Number((target * (1 + wave[i])).toFixed(3)),
      official,
      aggregator,
    });
  }
  return points;
}

export interface GpuMiningProfile {
  id: "A100" | "H100" | "H200";
  name: string;
  vram: string;
  powerKw: number; // GPU + host cooling draw
  coloPerHr: number; // Colocation overhead excluding electricity
  qwenOutputTokSec: number; // Conservative vLLM continuous batching output tok/s
  rawRentalBenchmarkName: string;
  rawRentalBenchmarkUsdHr: number;
  h2tGpuHrSpot: number;
  teeCapable: boolean;
}

export const GPU_MINING_PROFILES: GpuMiningProfile[] = [
  {
    id: "A100",
    name: "NVIDIA A100 80GB",
    vram: "80GB HBM2e",
    powerKw: 0.55,
    coloPerHr: 0.076, // 0.55 * 0.08 = $0.044 power + $0.076 colo = $0.12/hr total
    qwenOutputTokSec: 500,
    rawRentalBenchmarkName: "Vast.ai Raw Spot",
    rawRentalBenchmarkUsdHr: 1.26,
    h2tGpuHrSpot: 1.18,
    teeCapable: false,
  },
  {
    id: "H100",
    name: "NVIDIA H100 80GB SXM",
    vram: "80GB HBM3",
    powerKw: 0.9,
    coloPerHr: 0.11,
    qwenOutputTokSec: 1250,
    rawRentalBenchmarkName: "RunPod Raw Spot",
    rawRentalBenchmarkUsdHr: 2.69,
    h2tGpuHrSpot: 2.18,
    teeCapable: true,
  },
  {
    id: "H200",
    name: "NVIDIA H200 141GB SXM",
    vram: "141GB HBM3e",
    powerKw: 1.0,
    coloPerHr: 0.14,
    qwenOutputTokSec: 1650,
    rawRentalBenchmarkName: "Neocloud Median",
    rawRentalBenchmarkUsdHr: 3.45,
    h2tGpuHrSpot: 2.85,
    teeCapable: true,
  },
];

export function computeMiningEconomics(params: {
  gpu: GpuMiningProfile;
  gpuCount: number;
  powerRatePerKwh: number;
  utilizationPct: number;
  outputClearingPrice: number;
  inputClearingPrice: number;
  throughputMultiplier?: number;
}) {
  const {
    gpu,
    gpuCount,
    powerRatePerKwh,
    utilizationPct,
    outputClearingPrice,
    inputClearingPrice,
    throughputMultiplier = 1,
  } = params;
  const powerCostPerHr = gpu.powerKw * powerRatePerKwh;
  const totalCostPerCardHr = powerCostPerHr + gpu.coloPerHr;

  // 3:1 input-to-output token ratio under vLLM continuous batching
  const effectiveTokSec = gpu.qwenOutputTokSec * throughputMultiplier;
  const outputMillionsPerHrFull = (effectiveTokSec * 3600) / 1_000_000;
  const inputMillionsPerHrFull = outputMillionsPerHrFull * 3;
  const grossRevFullHr =
    inputMillionsPerHrFull * inputClearingPrice +
    outputMillionsPerHrFull * outputClearingPrice;

  const util = utilizationPct / 100;
  const grossRevPerCardHr = grossRevFullHr * util;
  const netProfitPerCardHr = grossRevPerCardHr - totalCostPerCardHr;
  const netMonthlyPerCard = netProfitPerCardHr * 24 * 30;

  const otcBlendedRevPerCardHr = grossRevPerCardHr * 1.08;
  const bestLane =
    grossRevPerCardHr >= gpu.h2tGpuHrSpot
      ? "Token mining (Tokenrate)"
      : "Raw GPU-hr CLOB";

  return {
    effectiveTokSec: Math.round(effectiveTokSec),
    powerCostPerHr,
    totalCostPerCardHr,
    grossRevFullHr,
    grossRevPerCardHr,
    grossRevAt50: grossRevFullHr * 0.5,
    grossRevAt75: grossRevFullHr * 0.75,
    netProfitPerCardHr,
    netMonthlyPerCard,
    fleetGrossHr: grossRevPerCardHr * gpuCount,
    fleetNetMonthly: netMonthlyPerCard * gpuCount,
    fleetPowerMonthly: totalCostPerCardHr * 720 * gpuCount,
    otcBlendedRevPerCardHr,
    bestLane,
    vsRawRentalPct:
      ((grossRevPerCardHr - gpu.rawRentalBenchmarkUsdHr) /
        gpu.rawRentalBenchmarkUsdHr) *
      100,
  };
}
