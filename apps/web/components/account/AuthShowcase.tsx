"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import type { Expose, Locale } from "@/lib/types";
import { AUTH_CARDS } from "@/lib/demo/auth-showcase";
import { AUTH_DESIGNS } from "@/lib/demo/auth-designs";
import { DEMO_BRAND, DEMO_PHOTOS, sampleExpose } from "@/lib/demo/sample";
import { buildExposeModel } from "@/lib/expose/model";
import { ExposeScope } from "@/components/expose/ExposeScope";
import { DemoProvider } from "@/components/expose/Heading";
import { ScaledPage } from "@/components/expose/ScaledPage";
import { renderPage } from "@/components/expose/renderPage";
import { BrochureStack } from "./BrochureStack";

function photoFiles(urls: string[]): Expose["files"] {
  return urls.map((url, i) => ({ id: `auth-photo-${i}`, kind: "photo", url, position: i, is_cover: i === 0 }));
}

function Card({ index }: { index: number }) {
  const locale = useLocale() as Locale;
  const model = useMemo(() => {
    const card = AUTH_CARDS[index];
    const base = sampleExpose({ language: locale, data: card.data as Expose["data"] });
    const files = card.photos.length
      ? [...photoFiles(card.photos), ...base.files.filter((f) => f.kind !== "photo")]
      : base.files;
    const e: Expose = {
      ...base,
      cover_url: card.photos[0] ?? DEMO_PHOTOS[0],
      files,
      style: { ...base.style, design: AUTH_DESIGNS[card.design] },
    };
    return buildExposeModel(e, { brand: DEMO_BRAND });
  }, [index, locale]);
  const kind = AUTH_CARDS[index].kind;
  const at = Math.max(0, model.pages.findIndex((p) => p.kind === kind));
  return (
    <DemoProvider value>
      <ExposeScope model={model} mode="screen" className="size-full">
        <ScaledPage shadow={false}>{renderPage(model, model.pages[at], at, { watermark: false })}</ScaledPage>
      </ExposeScope>
    </DemoProvider>
  );
}

/** The exposés beside the sign-in / register form: fixed-seed designs, see lib/demo/auth-showcase.ts. */
export function AuthShowcase() {
  return <BrochureStack count={AUTH_CARDS.length} render={(i) => <Card index={i} />} />;
}
