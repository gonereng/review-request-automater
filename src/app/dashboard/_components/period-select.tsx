"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Icon } from "./icon";

export function PeriodSelect({ value, options }: { value: number; options: readonly number[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Period</span>
      <select
        value={value}
        disabled={pending}
        onChange={(e) => startTransition(() => router.push(`/dashboard?days=${e.target.value}`))}
        className="appearance-none rounded border border-line bg-surface py-1.5 pr-9 pl-3 text-xs text-neutral-900 focus:border-primary focus:outline-none disabled:opacity-60"
      >
        {options.map((d) => (
          <option key={d} value={d}>
            Last {d} days
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 text-neutral-700">
        <Icon name="chevronDown" />
      </span>
    </label>
  );
}
