import type { ReactNode } from "react";
import { fontVariables } from "@/lib/fonts";
import "@/app/globals.css";

export const metadata = { robots: { index: false, follow: false }, title: "QA harness" };

/** Root layout of the design QA harness (see page.tsx): the brochure fonts, no app chrome. */
export default function QaLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={fontVariables}>
      <body style={{ margin: 0, background: "white" }}>{children}</body>
    </html>
  );
}
