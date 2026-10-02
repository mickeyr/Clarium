import { useEffect, useState } from "react";
import { MoonIcon, SunIcon, SystemThemeIcon } from "./icons";

const THEMES = {
  system: { label: "System", Icon: SystemThemeIcon, next: "light" },
  light: { label: "Light", Icon: SunIcon, next: "dark" },
  dark: { label: "Dark", Icon: MoonIcon, next: "system" },
} as const;
type Theme = keyof typeof THEMES;

const root = document.documentElement;

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(
    () => (root.dataset.theme as Theme | undefined) ?? "system",
  );

  useEffect(() => {
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
    try {
      if (theme === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", theme);
    } catch {
      // Storage can be blocked (private mode); the choice still applies for this visit.
    }
  }, [theme]);

  const { label, Icon, next } = THEMES[theme];
  const hint = `Theme: ${label}. Switch to ${THEMES[next].label}`;
  return (
    <button
      type="button"
      aria-label={hint}
      title={hint}
      onClick={() => setTheme(next)}
      className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-line hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Icon />
    </button>
  );
}
