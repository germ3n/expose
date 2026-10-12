import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { title: `404 · ${siteConfig.name}`, robots: { index: false } };

/**
 * 404 inside a locale segment. Deliberately static and language-neutral: this page also renders for paths whose
 * first segment is no locale at all (/llms.txt, /foo.bar), where there is no request locale to translate with, and a
 * translation lookup there turned the 404 into a 500.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl tracking-[-0.02em]">Seite nicht gefunden</h1>
      <p className="text-muted-foreground">Page not found · Página no encontrada</p>
      <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
        {siteConfig.name}
      </Link>
    </main>
  );
}
