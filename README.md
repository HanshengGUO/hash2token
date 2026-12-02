# Hash2Token (H2T) Interactive MVP Prototype

**Unified Trade-or-Deliver Compute and Open-Weight Inference Exchange on Base (Denim).**

Hash2Token unifies standardized physical GPU compute (`H200`, `H100`, `A100`) and late-2026 open-weight LLM inference markets (`Qwen3.8 27B`, `DeepSeek V4.1 Flash`, `Z.ai GLM 5.3`, `Kimi K3.1 Pro`, `MiniMax M3.1 Flash`), benchmarked against live OpenRouter provider ranges, onto one Base L2 exchange with three liquidity lanes:

1. **Unified Trade-or-Deliver CLOB**: Buy, hold, and resell standardized ERC-20 compute/token receipts on one shared order book without consuming GPUs, or burn on demand for 1:1 physical API/GPU delivery.
2. **Direct Auto-Taker API (`x402`) and Institutional OTC / RFQ**: Developers and autonomous AI agents skip order books via sub-50ms Auto-Taker sweeps (`0.40%` USDC fee), while institutions execute zero-slippage vault blocks with Base Denim `B20` KYC and ZK Hidden orders.
3. **Useful GPU Mining and Managed GPU Vaults**: Turn physical GPUs from raw bare rental into productive AI inference (`Hashprice -> Tokenrate`) with 1-line Docker onboarding and live Base USDC payouts.

---

## Quick Start (WSL Ubuntu)

```bash
cd ~/hash2token
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Supports both **Light** (default architectural stone) and **Dark** (obsidian ink) institutional themes via the top-right toggle.

```bash
# Type-check and production build
npx tsc --noEmit
npm run build
npm run start
```

---

## Full Documentation

For the complete Chinese architecture walkthrough, OpenRouter pricing benchmarks, data model reference, modification cookbook, Next.js 16 troubleshooting notes, and 90-second pitch demo script, see **[`PROJECT_GUIDE.md`](./PROJECT_GUIDE.md)**.
