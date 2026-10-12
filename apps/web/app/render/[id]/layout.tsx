import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/lib/fonts";
import "@/app/globals.css";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: `${siteConfig.name} render` };

/** Minimal root layout for the internal PDF render route (no locale routing, no app chrome). */
export default function RenderLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={fontVariables}>
      <body style={{ margin: 0, background: "white" }}>{children}</body>
    </html>
  );
}
