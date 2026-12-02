"use client";

import React, { useMemo, useState } from "react";
import { useTheme } from "next-themes";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
  LabelList,
} from "recharts";
import { useExchange } from "@/context/exchange-context";
import { GPU_MINING_PROFILES, MARKETS, computeMiningEconomics } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Frame, PageHeader, PanelHeader, Stat } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatPrice, formatUsd, niceTicks } from "@/lib/utils";

const MODEL_THROUGHPUT_SCALE: Record<string, number> = {
  "QWEN3.8-1M": 1.0, // 500 tok/s on A100 -> $1.26 to $1.89/hr at 50-75% util
  "DS-V4.1-1M": 2.35, // Sparse 16B active MoE -> high output throughput
  "GLM-5.3-1M": 0.72, // Larger flagship weights
  "MINIMAX-M3.1-1M": 3.1, // Fast 23B active MoE
};

export function MiningView() {
  const { deployMinerNode, deployedNodes } = useExchange();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [gpuId, setGpuId] = useState<"A100" | "H100" | "H200">("A100");
  const [modelId, setModelId] = useState<string>("QWEN3.8-1M");
  const [gpuCount, setGpuCount] = useState<number>(1);
  const [powerRate, setPowerRate] = useState<number>(0.08);
  const [utilization, setUtilization] = useState<number>(75);
  const [managedVault, setManagedVault] = useState<boolean>(true);

  const gpu = GPU_MINING_PROFILES.find((g) => g.id === gpuId) ?? GPU_MINING_PROFILES[0];
  const mineableModels = MARKETS.filter(
    (m) => m.category === "token" && MODEL_THROUGHPUT_SCALE[m.id] !== undefined
  );
  const selectedModel = mineableModels.find((m) => m.id === modelId) ?? mineableModels[0];

  const econ = useMemo(
    () =>
      computeMiningEconomics({
        gpu,
        gpuCount,
        powerRatePerKwh: powerRate,
        utilizationPct: utilization,
        outputClearingPrice: selectedModel.spotPrice,
        inputClearingPrice: selectedModel.inputTokenPrice ?? 0.1,
        throughputMultiplier: MODEL_THROUGHPUT_SCALE[selectedModel.id] ?? 1,
      }),
    [gpu, gpuCount, powerRate, utilization, selectedModel]
  );

  const vaultPerfFeeFactor = managedVault ? 0.95 : 1.0;
  const effectiveHourlyPerCard = managedVault
    ? econ.otcBlendedRevPerCardHr * vaultPerfFeeFactor
    : econ.grossRevPerCardHr;
  const effectiveNetMonthlyFleet =
    (effectiveHourlyPerCard - econ.totalCostPerCardHr) * 720 * gpuCount;

  const chartData = [
    {
      name: "Power + colo cost",
      usdHr: Number(econ.totalCostPerCardHr.toFixed(2)),
      color: isDark ? "#f0506f" : "#c8284b",
    },
    {
      name: gpu.rawRentalBenchmarkName,
      usdHr: gpu.rawRentalBenchmarkUsdHr,
      color: isDark ? "#5a6070" : "#9aa0ac",
    },
    {
      name: "H2T raw GPU-hr",
      usdHr: gpu.h2tGpuHrSpot,
      color: isDark ? "#8a91a1" : "#6b7280",
    },
    {
      name: "H2T token mining",
      usdHr: Number(econ.grossRevPerCardHr.toFixed(2)),
      color: isDark ? "#1fbf80" : "#0a7f52",
    },
    {
      name: "Managed vault",
      usdHr: Number(econ.otcBlendedRevPerCardHr.toFixed(2)),
      color: isDark ? "#4d82ff" : "#0052ff",
    },
  ];

  const maxChartVal = Math.max(...chartData.map((d) => d.usdHr));
  const { ticks: xTicks, domain: xDomain, step: xStep } = niceTicks(0, maxChartVal * 1.12, 5);
  const xDecimals = xStep >= 1 ? 0 : 2;

  const dockerCmd = managedVault
    ? `docker run -d --gpus all h2t/vllm-vault-agent --gpu ${gpu.id.toLowerCase()} --mode auto-switch --stake-usdc ${(
        gpuCount * 500
      ).toLocaleString("en-US")}`
    : `docker run -d --gpus all h2t/vllm-node --model ${selectedModel.symbol.toLowerCase()} --precision fp8 --stake-usdc ${(
        gpuCount * 500
      ).toLocaleString("en-US")}`;

  const handleDeploy = () => {
    deployMinerNode({
      gpuType: gpu.id,
      gpuCount,
      modelId: selectedModel.id,
      mode: managedVault ? "MANAGED_VAULT" : "SELF_HOSTED",
      estHourlyUsdc: Number(effectiveHourlyPerCard.toFixed(2)),
    });
  };

  const labelColor = isDark ? "#d5dbe7" : "#272b34";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Turn physical GPUs into USDC inference revenue"
        description="Model Hashprice to Tokenrate economics across open-weight inference, raw GPU-hr orders, and Managed GPU Vaults."
        meta="Native Base USDC payouts, zero token emissions"
      />

      <Frame>
        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Fleet and energy controls */}
          <div className="min-w-0 space-y-6 p-5 lg:col-span-5">
            <PanelHeader
              className="p-0"
              title="Fleet and energy parameters"
              description="Single-card margin under conservative vLLM batching."
            />

            <div className="space-y-2">
              <span className="block text-[13px] font-medium text-foreground">
                Physical GPU class
              </span>
              <Segmented
                fullWidth
                aria-label="GPU class"
                value={gpuId}
                onValueChange={setGpuId}
                options={[
                  { value: "A100", label: "A100" },
                  { value: "H100", label: "H100" },
                  { value: "H200", label: "H200" },
                ]}
              />
              <div className="text-[13px] text-muted-foreground">
                {gpu.name}, {gpu.vram}
                {gpu.teeCapable ? ", NVIDIA TEE capable" : ""}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="mining-model-select"
                className="block text-[13px] font-medium text-foreground"
              >
                Benchmark open-weight model
              </label>
              <Select value={modelId} onValueChange={setModelId}>
                <SelectTrigger id="mining-model-select" aria-label="Benchmark model">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  {mineableModels.map((m) => (
                    <SelectItem
                      key={m.id}
                      value={m.id}
                      meta={`${formatPrice(m.spotPrice, 2)} / 1M out`}
                    >
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">GPU count</span>
                  <span className="num font-semibold text-foreground">
                    {gpuCount}x {gpu.id}
                  </span>
                </div>
                <Slider
                  value={[gpuCount]}
                  min={1}
                  max={32}
                  step={1}
                  onValueChange={(v) => setGpuCount(v[0])}
                  aria-label="GPU count"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">Electricity rate</span>
                  <span className="num font-semibold text-foreground">
                    ${powerRate.toFixed(2)} / kWh
                  </span>
                </div>
                <Slider
                  value={[powerRate]}
                  min={0.04}
                  max={0.16}
                  step={0.01}
                  onValueChange={(v) => setPowerRate(v[0])}
                  aria-label="Electricity rate"
                />
                <div className="num text-[13px] text-muted-foreground">
                  Power ${econ.powerCostPerHr.toFixed(3)}/hr + colo ${gpu.coloPerHr.toFixed(3)}
                  /hr ={" "}
                  <strong className="font-semibold text-destructive">
                    ${econ.totalCostPerCardHr.toFixed(2)}/hr operating cost
                  </strong>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="text-muted-foreground">Target utilization</span>
                  <span className="num font-semibold text-success">{utilization}%</span>
                </div>
                <Slider
                  value={[utilization]}
                  min={30}
                  max={90}
                  step={5}
                  onValueChange={(v) => setUtilization(v[0])}
                  aria-label="Target utilization"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[13px] font-semibold text-foreground">
                    Managed GPU Vault (auto-switch)
                  </div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                    Automatically shifts cards across top-yield open models, institutional OTC
                    blocks, and raw GPU-hr orders (5% performance fee).
                  </p>
                </div>
                <Switch
                  checked={managedVault}
                  onCheckedChange={setManagedVault}
                  aria-label="Toggle Managed GPU Vault"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-[13px] text-muted-foreground">
                  <span>Live vault routing</span>
                  <span className="font-medium text-link">Lead lane: {econ.bestLane}</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-success transition-[width] duration-300"
                    style={{ width: managedVault ? "62%" : "100%" }}
                  />
                  {managedVault && (
                    <>
                      <div
                        className="h-full bg-primary transition-[width] duration-300"
                        style={{ width: "26%" }}
                      />
                      <div
                        className="h-full bg-muted-foreground/40 transition-[width] duration-300"
                        style={{ width: "12%" }}
                      />
                    </>
                  )}
                </div>
                <div className="num flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-success" />
                    Token mining {managedVault ? "62%" : "100%"}
                  </span>
                  {managedVault && (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      OTC blocks 26%
                    </span>
                  )}
                  {managedVault && (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                      Raw GPU-hr 12%
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* KPIs, chart, deployment */}
          <div className="flex min-w-0 flex-col divide-y divide-border lg:col-span-7">
            <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Stat
                label="Revenue per card"
                value={formatUsd(effectiveHourlyPerCard, 2)}
                unit="/hr"
                valueClassName="text-success"
                sub={`50% to 75% band: $${econ.grossRevAt50.toFixed(2)} to $${econ.grossRevAt75.toFixed(2)}/hr`}
              />
              <Stat
                label={`Fleet net cash flow, ${gpuCount}x ${gpu.id}`}
                value={formatUsd(effectiveNetMonthlyFleet, 0)}
                unit="/mo"
                sub={`Net of ${formatUsd(econ.fleetPowerMonthly, 0)}/mo power and colo`}
              />
              <Stat
                label={`Edge vs ${gpu.rawRentalBenchmarkName}`}
                value={`${econ.vsRawRentalPct >= 0 ? "+" : ""}${econ.vsRawRentalPct.toFixed(0)}%`}
                valueClassName="text-link"
                sub={`Baseline ${formatUsd(gpu.rawRentalBenchmarkUsdHr, 2)}/hr bare rental`}
              />
            </div>

            <div className="space-y-3 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-foreground">
                  Single-card hourly economics
                </h3>
                <span className="num text-[13px] text-muted-foreground">
                  {econ.effectiveTokSec.toLocaleString()} output tok/s batched, 3:1 in/out
                </span>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 64, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke={isDark ? "#22252e" : "#ecece6"}
                    />
                    <XAxis
                      type="number"
                      domain={xDomain}
                      ticks={xTicks}
                      tickFormatter={(v) => `$${Number(v).toFixed(xDecimals)}`}
                      tick={{ fontSize: 13, fill: isDark ? "#9aa0ac" : "#5a606d" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={150}
                      tick={{ fontSize: 13, fill: isDark ? "#d5dbe7" : "#272b34" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{
                        fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                      }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0];
                        return (
                          <div className="num rounded-lg border border-border bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-popover">
                            <span className="text-muted-foreground">{item.payload?.name}: </span>
                            <span className="font-semibold text-foreground">
                              ${Number(item.value).toFixed(2)} / hr
                            </span>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="usdHr" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
                      {chartData.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                      <LabelList
                        dataKey="usdHr"
                        content={({ x, y, width, height, value }) => (
                          <text
                            x={Number(x) + Number(width) + 8}
                            y={Number(y) + Number(height) / 2}
                            fill={labelColor}
                            fontSize={13}
                            fontWeight={600}
                            textAnchor="start"
                            dominantBaseline="central"
                            className="num"
                          >
                            ${Number(value).toFixed(2)}
                          </text>
                        )}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <PanelHeader
                className="p-0"
                title="Node onboarding via vLLM and Docker"
                description="Deploy simulated hardware to add real ask liquidity on the CLOB and stream Base USDC."
                actions={
                  <span className="num text-[13px] text-muted-foreground">
                    {deployedNodes.length} active{" "}
                    {deployedNodes.length === 1 ? "node" : "nodes"}
                  </span>
                }
              />

              <CodeBlock code={dockerCmd} title="Terminal" prompt="$" />

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="num text-[13px] text-muted-foreground">
                  Requires{" "}
                  <strong className="font-semibold text-foreground">
                    {formatUsd(gpuCount * 500, 0)} USDC
                  </strong>{" "}
                  slashing bond ($500/GPU, fully refundable on clean exit).
                </p>
                <Button onClick={handleDeploy} className="shrink-0">
                  Deploy {gpuCount}x {gpu.id} node
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Frame>
    </div>
  );
}
