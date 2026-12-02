"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Minimal tokenizer for the JS and shell snippets shown in the demo.
 * Capture groups map, in order, to TOKEN_CLASS below.
 */
const TOKEN_RE =
  /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|await|async|import|from|new|return|true|false|export|function)\b|(--[a-z][\w-]*)|\b(\d+(?:\.\d+)?[A-Za-z]*)\b|([A-Za-z_$][\w$]*)(?=\s*:(?!:))|([A-Za-z_$][\w$]*)(?=\()/g;

const TOKEN_CLASS = [
  "text-[#7d8596]", // comment
  "text-[#9fdcae]", // string
  "text-[#c7a6ff]", // keyword
  "text-[#8fc1ff]", // CLI flag
  "text-[#f5bd76]", // number
  "text-[#8fc1ff]", // object key
  "text-[#7fd8f0]", // function call
];

function highlight(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of code.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) out.push(code.slice(last, index));
    const group = match.slice(1).findIndex((g) => g !== undefined);
    out.push(
      <span key={key++} className={TOKEN_CLASS[group]}>
        {match[0]}
      </span>
    );
    last = index + match[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

export function useCopy(timeoutMs = 1800) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const copy = React.useCallback(
    (text: string) => {
      navigator.clipboard?.writeText(text).catch(() => undefined);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), timeoutMs);
    },
    [timeoutMs]
  );
  return { copied, copy };
}

export function CopyButton({
  text,
  tone = "dark",
  className,
}: {
  text: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={copied ? "Copied" : "Copy to clipboard"}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium transition-colors duration-150",
        tone === "dark"
          ? "text-[#c3cad8] hover:bg-white/[0.08] hover:text-white"
          : "border border-border bg-card text-foreground shadow-frame hover:bg-muted",
        className
      )}
    >
      {copied ? (
        <Check className={cn("h-3.5 w-3.5", tone === "dark" ? "text-[#5fe0a8]" : "text-success")} />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

export function CodeBlock({
  code,
  title,
  prompt,
  className,
  wrap = false,
}: {
  code: string;
  title?: React.ReactNode;
  /** Shell prompt glyph rendered before single-line commands. */
  prompt?: string;
  className?: string;
  wrap?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-[#1d222c] bg-terminal text-[#d5dbe7]",
        className
      )}
    >
      {title !== undefined ? (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] py-1.5 pl-4 pr-1.5">
          <span className="truncate text-[13px] text-[#9aa3b5]">{title}</span>
          <CopyButton text={code} />
        </div>
      ) : null}
      <pre
        className={cn(
          "font-mono-code overflow-x-auto p-4 text-[13px] leading-[1.7]",
          wrap && "whitespace-pre-wrap break-words"
        )}
      >
        <code>
          {prompt && <span className="select-none text-[#7d8596]">{prompt} </span>}
          {highlight(code)}
        </code>
      </pre>
    </div>
  );
}
