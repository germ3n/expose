"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

/*
 * next-themes renders an inline script that sets the theme class before the first paint. It only has to run from
 * the server HTML; when React renders the provider in the browser (e.g. a new root layout after signing in) React 19
 * warns about the script. There it is marked as a data block instead (the provider applies the theme itself, and the
 * script carries suppressHydrationWarning, so the different type is fine during hydration).
 */
const themeScript = { type: typeof window === "undefined" ? "text/javascript" : "text/plain" };

/** Client-side providers: theme (light/dark/system), TanStack Query, tooltips, toasts. */
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { refetchOnWindowFocus: false, retry: 1, staleTime: 15_000 },
        },
      }),
  );
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={themeScript}>
      <QueryClientProvider client={client}>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-center" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
