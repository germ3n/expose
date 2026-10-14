import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Section, SectionHead } from "./Section";

/** Demo rows of the guest list the answers land in: one per answer state. */
const ROWS = [
  ["g1", "yes"],
  ["g2", "pending"],
  ["g3", "no"],
] as const;

const STATUS_TONE = {
  yes: "bg-emph text-emph-foreground",
  pending: "bg-neutral-100 text-neutral-600",
  no: "bg-status-warning-bg text-neutral-800",
} as const;

/**
 * The premium guest link (plans only): a mock of the public RSVP page, built from its real texts, next to the
 * guest list the answers land in. Says plainly that single packets keep the list by hand.
 */
export function GuestLinkSection() {
  const t = useTranslations("landing.guestLink");
  const tr = useTranslations("rsvp");
  const ts = useTranslations("wizard.guests.status");
  return (
    <Section id="guest-link" tone="subtle">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="flex flex-col gap-5">
          <ul className="flex flex-col gap-3">
            {(["p1", "p2", "p3", "p4"] as const).map((k) => (
              <li key={k} className="flex gap-3 text-[15px] text-neutral-700">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emph text-emph-foreground">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                {t(k)}
              </li>
            ))}
          </ul>
          <p className="text-sm text-neutral-600">
            {t("note")}{" "}
            <Link href="/#pricing" className="font-medium text-neutral-950 underline underline-offset-4">
              {t("toPricing")}
            </Link>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1.15fr_1fr]" role="img" aria-label={t("mockLabel")}>
          {/* what a guest sees on the RSVP page */}
          <div className="flex flex-col gap-3 rounded-xl bg-background p-5 shadow-md">
            <span className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("mockEvent")}</span>
            <span className="font-heading text-xl tracking-[-0.02em]">{tr("question")}</span>
            <div className="grid gap-2">
              <span className="rounded-lg bg-emph px-3 py-2 text-sm text-emph-foreground">{tr("yes")}</span>
              <span className="rounded-lg border border-border px-3 py-2 text-sm text-neutral-600">{tr("no")}</span>
            </div>
            <div>
              <div className="mb-1 text-xs font-medium">{tr("dietary")}</div>
              <div className="flex h-9 items-center rounded-lg border border-border px-2.5 text-sm text-neutral-400">{tr("dietaryPlaceholder")}</div>
            </div>
          </div>
          {/* where the answers land: the organiser's guest list */}
          <div className="flex flex-col gap-2 self-end rounded-xl bg-background p-4 shadow-sm">
            <span className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("listTitle")}</span>
            {ROWS.map(([k, status]) => (
              <div key={k} className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-sm last:border-0">
                <span className="truncate">{t(`mockGuests.${k}`)}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", STATUS_TONE[status])}>{ts(status)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
