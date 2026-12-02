import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Typographic minus (U+2212) so negative figures align with plus signs in tabular columns. */
export const MINUS = "\u2212";

function groupDigits(value: number, decimals: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatUsd(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "$0.00";
  const rounded = Number(value.toFixed(decimals));
  const sign = rounded < 0 ? MINUS : "";
  return `${sign}$${groupDigits(Math.abs(rounded), decimals)}`;
}

/** Always shows a leading sign: "+$1.53" or "−$37.67". Zero renders unsigned. */
export function formatSignedUsd(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "$0.00";
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) return `$${groupDigits(0, decimals)}`;
  return `${rounded > 0 ? "+" : MINUS}$${groupDigits(Math.abs(rounded), decimals)}`;
}

export function formatSignedPct(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) return `${(0).toFixed(decimals)}%`;
  return `${rounded > 0 ? "+" : MINUS}${Math.abs(rounded).toFixed(decimals)}%`;
}

export function formatPrice(value: number, decimals = 3): string {
  return `$${groupDigits(value, decimals)}`;
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatCount(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${Math.round(value / 1_000)}K`;
  return value.toLocaleString("en-US");
}

/** Deterministic UTC clock so server and client renders always agree. */
export function formatUtcTime(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(11, 19);
}

export function generateBaseTxHash(): string {
  const chars = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < 64; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function shortHash(hash: string): string {
  if (hash.length <= 14) return hash;
  return `${hash.slice(0, 8)}\u2026${hash.slice(-6)}`;
}

/** "Nice" axis ticks (1, 2, 2.5, 5 x 10^n steps) covering [min, max]. */
export function niceTicks(min: number, max: number, targetCount = 5) {
  const span = Math.max(max - min, 1e-9);
  const rawStep = span / Math.max(1, targetCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const residual = rawStep / magnitude;
  const step =
    (residual > 5 ? 10 : residual > 2.5 ? 5 : residual > 2 ? 2.5 : residual > 1 ? 2 : 1) *
    magnitude;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) {
    ticks.push(Number(v.toFixed(6)));
  }
  return { ticks, domain: [ticks[0], ticks[ticks.length - 1]] as [number, number], step };
}
