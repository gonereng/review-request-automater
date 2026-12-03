"use client";

import { useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";

export const ghostButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/[0.08]";

export function CopyButton({ text, label = "Copy", className = ghostButton }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the text is selectable */
        }
      }}
    >
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Copied" : label}
    </button>
  );
}
