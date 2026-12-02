"use client";

import React, { useMemo } from "react";
import { useTheme } from "next-themes";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
  type TooltipContentProps,
} from "recharts";
import { useExchange } from "@/context/exchange-context";
import { buildPriceHistory } from "@/lib/markets";
import { formatPrice, niceTicks } from "@/lib/utils";

export function PriceChart() {
  const { selectedMarket, selectedTenor, orderBook } = useExchange();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const isToken = selectedMarket.category === "token";
  const official = selectedMarket.officialPrice;
  const aggregator =
    selectedMarket.openRouterPrice ?? Number((selectedMarket.officialPrice * 0.65).toFixed(2));
  const aggLabel = isToken ? "OpenRouter avg" : "Cloud median";
  const officialLabel = isToken ? "Official API" : "Hyperscaler peak";

  const history = useMemo(() => {
    const base = buildPriceHistory(selectedMarket, selectedTenor);
    if (base.length > 0) {
      base[base.length - 1] = { ...base[base.length - 1], h2t: orderBook.midPrice };
    }
    return base;
  }, [selectedMarket, selectedTenor, orderBook.midPrice]);

  const h2tMin = Math.min(...history.map((p) => p.h2t));
  const { ticks, domain, step } = niceTicks(Math.min(h2tMin, aggregator), official, 5);
  const tickDecimals = step >= 5 ? 0 : 2;
  const linesClose = Math.abs(official - aggregator) / (domain[1] - domain[0]) < 0.1;

  const savingsVsOfficial = Math.round(((official - orderBook.midPrice) / official) * 100);
  const savingsVsAgg = Math.round(((aggregator - orderBook.midPrice) / aggregator) * 100);

  const accentStroke = isDark ? "#4d82ff" : "#0052ff";
  const officialStroke = isDark ? "#f0506f" : "#c8284b";
  const aggStroke = isDark ? "#e8a33d" : "#b4690e";
  const gridStroke = isDark ? "#22252e" : "#ecece6";
  const axisColor = isDark ? "#9aa0ac" : "#5a606d";

  const renderTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload || payload.length === 0) return null;
    const rows = [
      { key: "h2t", label: "Hash2Token CLOB", color: accentStroke },
      { key: "official", label: officialLabel, color: officialStroke },
      { key: "aggregator", label: aggLabel, color: aggStroke },
    ];
    return (
      <div className="min-w-[190px] rounded-lg border border-border bg-popover p-3 text-[13px] text-popover-foreground shadow-popover">
        <div className="num mb-2 font-medium text-muted-foreground">{label}</div>
        <div className="space-y-1.5">
          {rows.map((row) => {
            const item = payload.find((p) => p.dataKey === row.key);
            if (!item) return null;
            return (
              <div key={row.key} className="num flex items-center justify-between gap-6">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  {row.label}
                </span>
                <span className="font-semibold text-foreground">
                  {formatPrice(Number(item.value))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col p-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 pb-4 sm:flex-row sm:items-start">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5">
            <h1 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
              {selectedMarket.name}
            </h1>
            <span className="num text-[13px] text-muted-foreground">{selectedMarket.symbol}</span>
          </div>
          <p className="text-[13px] text-muted-foreground">
            {selectedMarket.releaseInfo}. {selectedMarket.vendorDispersionLabel}.
          </p>
        </div>

        <div className="num shrink-0 text-left text-[13px] sm:text-right">
          <div className="font-semibold text-success">{savingsVsOfficial}% below official</div>
          <div className="text-muted-foreground">
            {savingsVsAgg}% below {aggLabel.toLowerCase()}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[255px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 10, right: 12, left: -2, bottom: 0 }}>
            <defs>
              <linearGradient id="h2tPriceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={accentStroke} stopOpacity={0.18} />
                <stop offset="95%" stopColor={accentStroke} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 13, fill: axisColor }}
              axisLine={false}
              tickLine={false}
              minTickGap={28}
              tickMargin={6}
            />
            <YAxis
              domain={domain}
              ticks={ticks}
              tickFormatter={(v) => `$${Number(v).toFixed(tickDecimals)}`}
              tick={{ fontSize: 13, fill: axisColor }}
              axisLine={false}
              tickLine={false}
              width={54}
            />
            <Tooltip
              content={renderTooltip}
              cursor={{ stroke: axisColor, strokeDasharray: "3 3", strokeOpacity: 0.5 }}
            />
            <ReferenceLine
              y={official}
              stroke={officialStroke}
              strokeDasharray="4 4"
              strokeWidth={1.25}
              label={{
                value: `${officialLabel} ${formatPrice(official, 2)}`,
                position: linesClose ? "insideBottomRight" : "insideTopRight",
                fill: officialStroke,
                fontSize: 13,
                fontWeight: 500,
              }}
            />
            <ReferenceLine
              y={aggregator}
              stroke={aggStroke}
              strokeDasharray="4 4"
              strokeWidth={1.25}
              label={{
                value: `${aggLabel} ${formatPrice(aggregator, 2)}`,
                position: "insideTopLeft",
                fill: aggStroke,
                fontSize: 13,
                fontWeight: 500,
              }}
            />
            <Area
              type="monotone"
              dataKey="h2t"
              stroke={accentStroke}
              strokeWidth={2}
              fill="url(#h2tPriceGrad)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Legend + micro stats */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-3">
        <div className="num flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px]">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: accentStroke }} />
            Hash2Token CLOB{" "}
            <strong className="font-semibold text-foreground">
              {formatPrice(orderBook.midPrice)}
            </strong>
          </span>
          <span className="flex items-center gap-2 text-muted-foreground">
            <span
              className="h-0.5 w-4 rounded-full"
              style={{
                backgroundImage: `repeating-linear-gradient(90deg, ${officialStroke} 0 4px, transparent 4px 7px)`,
              }}
            />
            {officialLabel}{" "}
            <strong className="font-semibold text-foreground">{formatPrice(official, 2)}</strong>
          </span>
          <span className="flex items-center gap-2 text-muted-foreground">
            <span
              className="h-0.5 w-4 rounded-full"
              style={{
                backgroundImage: `repeating-linear-gradient(90deg, ${aggStroke} 0 4px, transparent 4px 7px)`,
              }}
            />
            {aggLabel}{" "}
            <strong className="font-semibold text-foreground">{formatPrice(aggregator, 2)}</strong>
          </span>
        </div>
        <div className="num flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
          {selectedMarket.inputTokenPrice !== undefined && (
            <span>
              Input{" "}
              <strong className="font-semibold text-foreground">
                {formatPrice(selectedMarket.inputTokenPrice, 2)}
              </strong>{" "}
              / 1M
            </span>
          )}
          <span>
            Backstop cap{" "}
            <strong className="font-semibold text-foreground">
              {formatPrice(selectedMarket.cloudBackstopCeiling, 2)}
            </strong>
          </span>
          {selectedMarket.teeAvailable && <span>NVIDIA TEE verified</span>}
        </div>
      </div>
    </div>
  );
}
