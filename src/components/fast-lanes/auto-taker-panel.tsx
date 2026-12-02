"use client";

import React, { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useExchange } from "@/context/exchange-context";
import { MARKETS } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Frame } from "@/components/ui/panel";
import { Switch } from "@/components/ui/switch";
import { cn, formatPrice, formatUsd, shortHash } from "@/lib/utils";

export function AutoTakerPanel() {
  const { getOrderBookFor, executeAutoTakerCall, takerFeeRate } = useExchange();
  const tokenMarkets = MARKETS.filter((m) => m.category === "token");

  const [modelId, setModelId] = useState<string>(tokenMarkets[0].id);
  const market = tokenMarkets.find((m) => m.id === modelId) ?? tokenMarkets[0];
  const book = getOrderBookFor(market.id, "SPOT");

  const [useX402, setUseX402] = useState<boolean>(true);
  const [prompt, setPrompt] = useState<string>(market.samplePrompt);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamText, setStreamText] = useState<string>("");
  const [lastReceipt, setLastReceipt] = useState<{
    costUsdc: number;
    feeUsdc: number;
    officialCostUsdc: number;
    openRouterCostUsdc: number;
    txHash: string;
    blockNumber: number;
    sweepMs: number;
    sampledAudit: boolean;
    promptTokens: number;
    outputTokens: number;
    bestAsk: number;
  } | null>(null);

  useEffect(() => {
    setPrompt(market.samplePrompt);
    setStreamText("");
    setLastReceipt(null);
  }, [market.id, market.samplePrompt]);

  const handleRun = () => {
    if (isStreaming) return;
    const promptTokens = Math.max(120, Math.round(prompt.length * 1.8));
    const outputTokens = 420;
    const bestAsk = book.asks[0].price;

    const receipt = executeAutoTakerCall({
      marketId: market.id,
      promptTokens,
      outputTokens,
      useX402,
    });
    setLastReceipt({ ...receipt, promptTokens, outputTokens, bestAsk });
    setIsStreaming(true);
    setStreamText("");

    const full = market.sampleResponse;
    let idx = 0;
    const timer = setInterval(() => {
      idx += 10;
      setStreamText(full.slice(0, idx));
      if (idx >= full.length) {
        clearInterval(timer);
        setIsStreaming(false);
      }
    }, 20);
  };

  const monthly100mH2t =
    100 * book.asks[0].price * (1 + takerFeeRate) +
    300 * (market.inputTokenPrice ?? 0.1) * (1 + takerFeeRate);
  const monthly100mOfficial =
    100 * market.officialPrice + 300 * ((market.inputTokenPrice ?? 0.1) * 4.25);
  const monthly100mOpenRouter =
    100 * (market.openRouterPrice ?? market.officialPrice * 0.8) +
    300 * ((market.inputTokenPrice ?? 0.1) * 1.4);

  const codeSnippet = useX402
    ? `// Autonomous AI agent: HTTP x402 pay-per-call in Base USDC
const res = await x402Fetch("https://api.hash2token.xyz/v1/chat/completions", {
  wallet: baseAgentSigner,
  body: JSON.stringify({
    model: "${market.symbol.toLowerCase()}",
    routing: "auto-taker-best-ask",
    messages: [{ role: "user", content: prompt }]
  })
});`
    : `// Drop-in OpenAI SDK replacement with automatic CLOB execution
import OpenAI from "openai";
const client = new OpenAI({
  baseURL: "https://api.hash2token.xyz/v1",
  apiKey: process.env.H2T_USDC_API_KEY
});
const stream = await client.chat.completions.create({
  model: "${market.symbol.toLowerCase()}", // Best ask $${book.asks[0].price.toFixed(3)}/1M
  messages: [{ role: "user", content: prompt }],
  stream: true
});`;

  return (
    <Frame>
      <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Playground */}
        <div className="flex min-w-0 flex-col lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-foreground">
                Auto-Taker API playground
              </h2>
              <p className="text-[13px] text-muted-foreground">
                One OpenAI-compatible request atomically sweeps the best CLOB ask and
                settles in under 50ms.
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-[13px]">
              <span className="font-medium text-foreground">HTTP x402 agent pay</span>
              <Switch
                checked={useX402}
                onCheckedChange={setUseX402}
                aria-label="Toggle HTTP x402 agent payment"
              />
            </div>
          </div>

          {/* Model rail */}
          <div className="no-scrollbar flex items-stretch gap-5 overflow-x-auto border-b border-border px-5">
            {tokenMarkets.map((m) => {
              const mBook = getOrderBookFor(m.id, "SPOT");
              const active = m.id === modelId;
              return (
                <button
                  key={m.id}
                  onClick={() => setModelId(m.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex shrink-0 flex-col items-start gap-0.5 border-b-2 pb-2 pt-2.5 text-left transition-colors duration-150",
                    active ? "border-primary" : "border-transparent"
                  )}
                >
                  <span
                    className={cn(
                      "text-[13px] font-medium leading-4",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {m.shortLabel}
                  </span>
                  <span className="num text-[13px] leading-4 text-muted-foreground">
                    {formatPrice(mBook.asks[0].price, 2)} / 1M
                  </span>
                </button>
              );
            })}
          </div>

          {/* Composer + stream output */}
          <div className="flex flex-1 flex-col gap-4 p-5">
            <div className="space-y-1.5">
              <label
                htmlFor="auto-taker-prompt"
                className="text-[13px] font-medium text-foreground"
              >
                Prompt ({market.name}, {market.releaseInfo})
              </label>
              <textarea
                id="auto-taker-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                className="w-full resize-none rounded-md border border-input bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-frame transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/15 dark:bg-background"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="num text-[13px] text-muted-foreground">
                Best ask{" "}
                <strong className="font-semibold text-foreground">
                  {formatPrice(book.asks[0].price)}/1M out
                </strong>
                , input{" "}
                <strong className="font-semibold text-foreground">
                  {formatPrice(market.inputTokenPrice ?? 0.1, 2)}/1M
                </strong>
                , fee{" "}
                <strong className="font-semibold text-link">
                  {(takerFeeRate * 100).toFixed(2)}%
                </strong>
              </div>
              <Button onClick={handleRun} disabled={isStreaming}>
                <Play className="h-3.5 w-3.5" />
                <span>
                  {isStreaming
                    ? "Streaming response..."
                    : useX402
                    ? "Send x402 request"
                    : "Send API request"}
                </span>
              </Button>
            </div>

            {/* Terminal stream output */}
            <div className="flex min-h-[220px] flex-1 flex-col gap-3 rounded-lg border border-[#1d222c] bg-terminal p-4 text-[#e6e9ef]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5 text-[13px] text-[#9aa3b5]">
                <span>
                  {lastReceipt
                    ? `Swept the CLOB in ${lastReceipt.sweepMs}ms, routed to a bonded vLLM miner`
                    : "Ready. Send a request to run an atomic CLOB sweep on Base Denim."}
                </span>
                {lastReceipt && (
                  <span className="text-[#5fe0a8]">
                    {lastReceipt.sampledAudit ? "2% logits verified" : "TEE attested"}, block #
                    {lastReceipt.blockNumber.toLocaleString()}
                  </span>
                )}
              </div>

              <pre className="font-mono-code flex-1 whitespace-pre-wrap text-[13px] leading-relaxed text-[#f1f3f7]">
                {streamText ||
                  "// Response streams directly from the lowest-priced compliant GPU miner.\n// Micro-USDC settles in 200ms Base Denim canonical blocks."}
                {isStreaming && (
                  <span className="animate-caret ml-0.5 inline-block h-3.5 w-1.5 bg-[#8fc1ff] align-middle" />
                )}
              </pre>

              {lastReceipt && (
                <div className="grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-3 text-[13px] sm:grid-cols-4">
                  <div>
                    <div className="text-[#9aa3b5]">H2T paid</div>
                    <div className="num mt-0.5 font-semibold text-[#5fe0a8]">
                      ${lastReceipt.costUsdc.toFixed(5)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9aa3b5]">Official API</div>
                    <div className="num mt-0.5 text-[#ff8fa8] line-through">
                      ${lastReceipt.officialCostUsdc.toFixed(5)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9aa3b5]">OpenRouter avg</div>
                    <div className="num mt-0.5 text-[#f5c56b]">
                      ${lastReceipt.openRouterCostUsdc.toFixed(5)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#9aa3b5]">Base Denim tx</div>
                    <div className="font-mono-code mt-0.5 text-[#8fc1ff]">
                      {shortHash(lastReceipt.txHash)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cost comparison + integration snippet */}
        <div className="flex min-w-0 flex-col divide-y divide-border lg:col-span-5">
          <div className="space-y-4 p-5">
            <div className="space-y-1">
              <h3 className="text-[15px] font-semibold text-foreground">
                Monthly spend at 100M output tokens
              </h3>
              <p className="text-[13px] text-muted-foreground">
                Assumes 300M input and 100M output tokens on {market.name}.
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  label: "Official vendor API",
                  cost: monthly100mOfficial,
                  barPct: 100,
                  color: "bg-destructive",
                  note: "Static list rate",
                },
                {
                  label: "OpenRouter weighted avg",
                  cost: monthly100mOpenRouter,
                  barPct: Math.min(
                    100,
                    Math.round((monthly100mOpenRouter / monthly100mOfficial) * 100)
                  ),
                  color: "bg-warning",
                  note: "Plus 5.5% credit-card top-up fee",
                },
                {
                  label: "Hash2Token Auto-Taker",
                  cost: monthly100mH2t,
                  barPct: Math.min(
                    100,
                    Math.max(2, Math.round((monthly100mH2t / monthly100mOfficial) * 100))
                  ),
                  color: "bg-primary",
                  note: "Live CLOB sweep, 0.40% USDC fee",
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="font-medium text-foreground">{row.label}</span>
                    <span className="num font-semibold text-foreground">
                      {formatUsd(row.cost, 2)}/mo
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-300",
                        row.color
                      )}
                      style={{ width: `${row.barPct}%` }}
                    />
                  </div>
                  <div className="text-[13px] text-muted-foreground">{row.note}</div>
                </div>
              ))}
            </div>

            <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Annual savings vs official</span>
              <span className="num font-semibold text-success">
                +{formatUsd(Math.max(0, (monthly100mOfficial - monthly100mH2t) * 12), 0)} / yr
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-5">
            <h3 className="text-[15px] font-semibold text-foreground">
              {useX402 ? "HTTP x402 agent snippet" : "OpenAI SDK drop-in"}
            </h3>
            <CodeBlock
              code={codeSnippet}
              title={useX402 ? "x402-agent.ts" : "openai-drop-in.ts"}
              className="flex-1"
            />
          </div>
        </div>
      </div>
    </Frame>
  );
}
