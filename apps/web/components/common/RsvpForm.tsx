"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { api, isApiError } from "@/lib/api";
import { useCaptcha } from "@/lib/captcha";
import type { RsvpEvent } from "@/lib/types";
import { longDate } from "@/lib/expose/model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { CaptchaWidget } from "./CaptchaWidget";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * A guest's answer to an invitation: coming or not, with how many, and what they eat. The answer goes straight into
 * the organiser's guest list (matched by e-mail address, else by name).
 */
export function RsvpForm({ token }: { token: string }) {
  const t = useTranslations("rsvp");
  const locale = useLocale();
  const captcha = useCaptcha("rsvp");
  const [event, setEvent] = useState<RsvpEvent | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [plusOnes, setPlusOnes] = useState(0);
  const [dietary, setDietary] = useState("");
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.rsvpEvent(token).then(setEvent, () => setMissing(true));
  }, [token]);

  if (missing) {
    return (
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl tracking-[-0.02em]">{t("missingTitle")}</h1>
        <p className="text-muted-foreground">{t("missingText")}</p>
      </div>
    );
  }
  if (!event) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Spinner className="size-5" />
      </div>
    );
  }

  const accent = { "--rsvp-accent": event.accent ?? "currentColor" } as CSSProperties;
  const when = [event.date ? longDate(event.date, locale) : null, event.start_time].filter(Boolean).join(" · ");
  const where = [event.venue_name, event.city].filter(Boolean).join(", ");

  const submit = async () => {
    if (!name.trim() || attending === null) return;
    setBusy(true);
    setError(null);
    try {
      await api.rsvpAnswer(token, {
        name: name.trim(),
        email: email.trim() || null,
        attending,
        plus_ones: attending ? plusOnes : 0,
        dietary: attending ? dietary.trim() || null : null,
        dietary_consent: attending && !!dietary.trim() && consent,
        note: note.trim() || null,
        captcha: await captcha.getToken(),
      });
      setDone(true);
    } catch (e) {
      setError(t(isApiError(e) && e.status === 429 ? "rateLimited" : "error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8" style={accent}>
      <header className="flex flex-col gap-2 border-b-2 border-[var(--rsvp-accent)] pb-6 text-center">
        {event.hosts ? <p className="font-mono text-xs tracking-[0.12em] text-neutral-500 uppercase">{event.hosts}</p> : null}
        <h1 className="text-4xl tracking-[-0.025em]">{event.title || t("untitled")}</h1>
        {when ? <p className="text-lg">{when}</p> : null}
        {where ? <p className="text-muted-foreground">{where}</p> : null}
      </header>

      {done ? (
        <div role="status" className="flex flex-col items-center gap-3 rounded-xl bg-neutral-50 p-8 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-status-success-bg text-status-success">
            <Check className="size-6" aria-hidden="true" />
          </span>
          <p className="text-xl">{attending ? t("thanksYes") : t("thanksNo")}</p>
          <p className="text-sm text-muted-foreground">{t("change")}</p>
        </div>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t("question")}>
            {([true, false] as const).map((yes) => (
              <button
                key={String(yes)}
                type="button"
                role="radio"
                aria-checked={attending === yes}
                onClick={() => setAttending(yes)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-4 py-4 text-base font-medium transition-colors",
                  attending === yes ? "border-neutral-950 bg-emph text-emph-foreground" : "border-border bg-background hover:border-neutral-400",
                )}
              >
                {yes ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
                {yes ? t("yes") : t("no")}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rsvp-name">{t("name")}</Label>
            <Input id="rsvp-name" value={name} maxLength={120} required autoComplete="name" onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rsvp-email">{t("email")}</Label>
            <Input id="rsvp-email" type="email" value={email} maxLength={254} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
            <p className="text-xs text-muted-foreground">{t("emailHint")}</p>
          </div>
          {attending ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rsvp-plus">{t("plusOnes")}</Label>
                <Input id="rsvp-plus" type="number" min={0} max={5} value={plusOnes} onChange={(e) => setPlusOnes(Math.max(0, Math.min(5, Number(e.target.value) || 0)))} className="w-28" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rsvp-diet">{t("dietary")}</Label>
                <Input id="rsvp-diet" value={dietary} maxLength={200} onChange={(e) => setDietary(e.target.value)} placeholder={t("dietaryPlaceholder")} />
                {dietary.trim() ? (
                  // dietary needs can reveal health or religion (Art. 9 GDPR): stored only with explicit consent
                  <label className="mt-1 flex items-start gap-2.5 text-sm">
                    <Checkbox id="rsvp-consent" checked={consent} onCheckedChange={(on) => setConsent(!!on)} className="mt-0.5" />
                    <span>{t("dietaryConsent")}</span>
                  </label>
                ) : null}
              </div>
            </>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rsvp-note">{t("note")}</Label>
            <Textarea id="rsvp-note" value={note} maxLength={400} rows={3} onChange={(e) => setNote(e.target.value)} />
          </div>
          <CaptchaWidget container={captcha.container} />
          {error ? <ErrorBanner message={error} /> : null}
          <Button type="submit" size="lg" disabled={busy || !name.trim() || attending === null || (!!attending && !!dietary.trim() && !consent)}>
            {busy ? <Spinner /> : null}
            {t("send")}
          </Button>
          <p className="text-xs text-muted-foreground">
            {t("privacy")}{" "}
            <Link href="/legal/privacy" className="underline underline-offset-2">
              {t("privacyLink")}
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
