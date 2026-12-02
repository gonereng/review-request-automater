/**
 * Light / dark / system theme. The choice lives in localStorage ("theme") so it works on every
 * page without a login; the .dark class on <html> is what the CSS reads.
 */
export type ThemeMode = "light" | "dark" | "system";
export const THEME_KEY = "theme";
export const THEME_EVENT = "themechange";

/**
 * Runs inline in <head> before the page paints, so there's no flash of the wrong theme.
 * Kept tiny and dependency-free; must stay in sync with resolveDark() below.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export function readMode(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function resolveDark(mode: ThemeMode): boolean {
  return mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
}

export function applyMode(mode: ThemeMode) {
  document.documentElement.classList.toggle("dark", resolveDark(mode));
}

export function setMode(mode: ThemeMode) {
  try {
    if (mode === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Private mode / blocked storage: still switch for this page view.
  }
  applyMode(mode);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: mode }));
}
