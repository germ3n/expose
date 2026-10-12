"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useErrorMessage } from "@/lib/queries";
import { WizardProvider, useWizard } from "@/lib/wizard/context";
import { usePreviewFlash } from "@/lib/preview-flash";
import { computeStepStates } from "@/lib/expose/fields";
import { Logo } from "@/components/common/Logo";
import { LocaleSwitcher } from "@/components/common/LocaleSwitcher";
import { AuthGate } from "@/components/common/AuthGate";
import { LegalLine } from "@/components/common/LegalLine";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Stepper } from "./Stepper";
import { SaveIndicator } from "./SaveIndicator";
import { PreviewPane } from "./PreviewPane";
import { ReadOnlyBanner } from "./ReadOnlyBanner";

function Inner({ children }: { children: ReactNode }) {
  const t = useTranslations("wizard");
  const params = useParams<{ step?: string }>();
  const step = Math.min(6, Math.max(1, Number(params.step) || 1));
  const { expose, required, saveState, readOnly } = useWizard();
  const [tab, setTab] = useState<"form" | "preview">("form");
  // on a phone the preview is its own tab: show it when an edit asks to be seen there
  usePreviewFlash(useCallback(() => setTab("preview"), []));
  const states = computeStepStates(expose, required);
  const showPane = step !== 6;

  return (
    <div className="flex min-h-dvh flex-col">
      <header data-app-chrome className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="flex h-16 items-center gap-3 px-3 sm:gap-5 sm:px-6">
          <Logo className="hidden sm:inline-flex" />
          <div className="mx-auto min-w-0">
            <Stepper exposeId={expose.id} current={step} states={states} />
          </div>
          <SaveIndicator state={saveState} locked={readOnly} />
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <Link href="/dashboard" aria-label={t("close")} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
            <X aria-hidden="true" />
          </Link>
        </div>
        {showPane ? (
          <div className="flex border-t border-border lg:hidden" role="tablist" aria-label={t("viewTabs")}>
            {(["form", "preview"] as const).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={cn(
                  "h-11 flex-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  tab === k ? "border-b-2 border-neutral-950" : "text-neutral-500",
                )}
              >
                {t(k === "form" ? "tabForm" : "tabPreview")}
              </button>
            ))}
          </div>
        ) : null}
      </header>
      {readOnly ? <ReadOnlyBanner exposeId={expose.id} /> : null}
      <div className={cn("flex-1", showPane && "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        <main
          id="main"
          className={cn(
            "px-4 pt-6 pb-24 sm:px-8 sm:pt-8",
            showPane ? "lg:border-r lg:border-border" : "mx-auto max-w-[var(--container-max)]",
            showPane && tab === "preview" && "hidden lg:block",
          )}
        >
          {children}
          <LegalLine className="mt-12 border-t border-border pt-5" />
        </main>
        {showPane ? (
          <aside
            data-app-chrome
            aria-label={t("livePreview")}
            className={cn("bg-neutral-100 lg:block", tab === "form" && "hidden")}
          >
            <div className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
              <PreviewPane step={step} />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

/** Wizard frame: header with stepper, form column and permanent live preview. */
export function WizardShell({ id, children }: { id: string; children: ReactNode }) {
  const errMsg = useErrorMessage();
  const t = useTranslations("wizard");
  return (
    <AuthGate>
      <WizardProvider
        id={id}
        fallback={(state, error) =>
          state === "error" ? (
            <div className="mx-auto flex max-w-md flex-col gap-4 p-10">
              <ErrorBanner message={errMsg(error)} />
              <Link href="/dashboard" className={buttonVariants()}>
                {t("toDashboard")}
              </Link>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-4 p-10" aria-busy="true">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-80 w-full" />
            </div>
          )
        }
      >
        <Inner>{children}</Inner>
      </WizardProvider>
    </AuthGate>
  );
}
