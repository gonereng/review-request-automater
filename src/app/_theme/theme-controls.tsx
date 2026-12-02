"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/app/dashboard/_components/icon";
import { applyMode, readMode, resolveDark, setMode, THEME_EVENT, THEME_KEY, type ThemeMode } from "./theme";

/** Current mode, kept in sync with other controls, other tabs and the OS setting. */
export function useThemeMode(): [ThemeMode, boolean, (m: ThemeMode) => void] {
  const [mode, setState] = useState<ThemeMode>("system");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      const m = readMode();
      setState(m);
      setDark(resolveDark(m));
    };
    sync();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      if (readMode() === "system") applyMode("system");
      sync();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY || e.key === null) {
        applyMode(readMode());
        sync();
      }
    };
    media.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      media.removeEventListener("change", onSystem);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  return [mode, dark, setMode];
}

/** Mounted once in the root layout: follows OS changes (in "system" mode) and other tabs. */
export function ThemeWatcher() {
  useThemeMode();
  return null;
}

/** Sun/moon button for the top bar: switches between light and dark. */
export function ThemeToggleButton({ className = "" }: { className?: string }) {
  const [, dark, set] = useThemeMode();
  return (
    <button
      onClick={() => set(dark ? "light" : "dark")}
      className={`grid size-9 place-items-center rounded-md bg-neutral-100 text-neutral-700 hover:bg-neutral-200 ${className}`}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

/** Light / Dark / System choice, for Settings. */
export function ThemeSelect() {
  const [mode, , set] = useThemeMode();
  const options: { value: ThemeMode; label: string; icon: "sun" | "moon" | "monitor" }[] = [
    { value: "light", label: "Light", icon: "sun" },
    { value: "dark", label: "Dark", icon: "moon" },
    { value: "system", label: "System", icon: "monitor" },
  ];
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-lg border border-line bg-neutral-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={mode === o.value}
          onClick={() => set(o.value)}
          className={`flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm transition-colors ${
            mode === o.value ? "bg-surface text-primary shadow-sm" : "text-neutral-600 hover:text-neutral-900"
          }`}
        >
          <Icon name={o.icon} />
          {o.label}
        </button>
      ))}
    </div>
  );
}
