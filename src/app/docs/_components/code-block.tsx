"use client";

import { useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";

/** Dark code panel (in both themes) with a copy button. */
export function CodeBlock({ code, label, maxHeight }: { code: string; label?: string; maxHeight?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    // palette-fixed: same colors in light and dark mode (see theme-dark-palette.css).
    <div className="palette-fixed overflow-hidden rounded-lg border border-neutral-800 bg-[#16130f] text-neutral-100 dark:border-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-neutral-400">
        <span>{label ?? ""}</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              // Clipboard blocked: the code can still be selected by hand.
            }
          }}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 hover:bg-white/10 hover:text-white"
          aria-label={label ? `Copy ${label}` : "Copy code"}
        >
          <Icon name={copied ? "check" : "list"} className="size-3.5" />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-auto p-4 text-[13px] leading-relaxed" style={maxHeight ? { maxHeight } : undefined}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
