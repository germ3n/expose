"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Light / dark switch: a sun in light mode, a moon in dark mode (CSS-only icon swap, so there is no hydration flash).
 * The choice is stored by next-themes; until the user clicks it follows the system setting.
 * The server cannot know the theme, so the label is rendered for light mode first and corrected right after
 * hydration; reading the theme during the first render would make the HTML differ from the server's.
 */
const noop = () => () => {};
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("common");
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const toDark = !hydrated || resolvedTheme !== "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label={toDark ? t("themeToDark") : t("themeToLight")}
      title={toDark ? t("themeToDark") : t("themeToLight")}
      onClick={() => setTheme(toDark ? "dark" : "light")}
    >
      <Sun className="hidden dark:block" aria-hidden="true" />
      <Moon className="dark:hidden" aria-hidden="true" />
    </Button>
  );
}
