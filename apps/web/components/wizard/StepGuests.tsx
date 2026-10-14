"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, Link2, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { api, isApiError } from "@/lib/api";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { FIELD_DEFS as F } from "@/lib/wizard/fields";
import { guestCounts, seatingPlan } from "@/lib/expose/seating";
import type { Guest, GuestInput, Rsvp } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/common/SelectField";
import { LinkButton } from "@/components/common/LinkButton";
import { Spinner } from "@/components/common/Spinner";
import { DataFieldGroup } from "./DataFieldGroup";
import { StepSection } from "./StepSection";

const RSVPS: Rsvp[] = ["pending", "yes", "no"];

/** "Name, Group" per line (also tab-separated, as pasted from a spreadsheet); "+1" after the name adds a companion. */
export function parseGuestList(text: string): GuestInput[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/\t|;|,/).map((x) => x.trim()))
    .filter((cells) => cells[0])
    .slice(0, 500)
    .map(([raw, group]) => {
      const plus = raw.match(/\s*\+\s*(\d)\s*$/);
      return {
        name: (plus ? raw.slice(0, plus.index) : raw).slice(0, 120),
        group: group?.slice(0, 80) || null,
        plus_ones: plus ? Math.min(5, Number(plus[1])) : 0,
        rsvp: "pending" as const,
        email: null,
        dietary: null,
        note: null,
      };
    });
}

/**
 * Step 3: the guest list and the seating chart. Guests are saved at once (not with the packet's autosave) and stay
 * editable after the download. The RSVP link lets guests answer themselves (part of the plans).
 */
export function StepGuests() {
  const t = useTranslations("wizard.guests");
  const errMsg = useErrorMessage();
  const { expose, refresh } = useWizard();
  // the server's list, with edits typed here but not saved yet (a field saves on blur)
  const [edits, setEdits] = useState<Record<string, Partial<Guest>>>({});
  const rows = useMemo(() => (expose.guest_list ?? []).map((g) => ({ ...g, ...edits[g.id] })), [expose.guest_list, edits]);
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [needsPlan, setNeedsPlan] = useState(false);

  const counts = useMemo(() => guestCounts(rows), [rows]);
  const tables = useMemo(() => seatingPlan(rows, expose.data.table_size, expose.data.guests), [rows, expose.data.table_size, expose.data.guests]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const addPasted = () =>
    run(async () => {
      const list = parseGuestList(paste);
      if (list.length) await api.addGuests(expose.id, list);
      setPaste("");
    });
  const save = (g: Guest, patch: Partial<GuestInput>) => {
    setEdits((now) => ({ ...now, [g.id]: { ...now[g.id], ...patch } }));
    api.updateGuest(expose.id, g.id, patch).catch((e) => toast.error(errMsg(e)));
  };
  const edit = (g: Guest, patch: Partial<Guest>) => setEdits((now) => ({ ...now, [g.id]: { ...now[g.id], ...patch } }));

  const link = expose.rsvp_link ? `${typeof window === "undefined" ? "" : window.location.origin}/${expose.language}${expose.rsvp_link}` : null;
  const createLink = async () => {
    setLinkBusy(true);
    try {
      await api.createRsvpLink(expose.id);
      await refresh();
    } catch (e) {
      if (isApiError(e) && e.status === 402) setNeedsPlan(true);
      else toast.error(errMsg(e));
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("summaryTitle")}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["invited", counts.invited],
              ["yes", counts.yes],
              ["pending", counts.pending],
              ["no", counts.no],
            ] as const
          ).map(([k, n]) => (
            <div key={k} className="rounded-lg bg-neutral-50 px-3 py-2.5">
              <dt className="text-xs text-muted-foreground">{t(`counts.${k}`)}</dt>
              <dd className="font-heading text-2xl">{n}</dd>
            </div>
          ))}
        </dl>
        {counts.dietary.length ? (
          <p className="text-sm text-muted-foreground">
            {t("dietary")}: {counts.dietary.map((d) => `${d.label} (${d.count})`).join(", ")}
          </p>
        ) : null}
      </StepSection>

      <StepSection title={t("rsvpTitle")} description={t("rsvpText")}>
        {link ? (
          <div className="flex flex-col gap-2 rounded-lg bg-neutral-50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input readOnly value={link} aria-label={t("rsvpLink")} className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigator.clipboard.writeText(link).then(() => toast.success(t("copied")), () => toast.error(t("copyFailed")))}
              >
                <Copy aria-hidden="true" /> {t("copy")}
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={linkBusy} onClick={() => api.deleteRsvpLink(expose.id).then(refresh, (e) => toast.error(errMsg(e)))}>
                {t("rsvpOff")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("rsvpHint")}</p>
          </div>
        ) : needsPlan ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
            <p className="min-w-0 flex-1 text-sm">{t("rsvpNeedsPlan")}</p>
            <LinkButton href="/billing" size="sm">
              {t("rsvpPlans")}
            </LinkButton>
          </div>
        ) : (
          <div>
            <Button type="button" variant="outline" onClick={createLink} disabled={linkBusy}>
              {linkBusy ? <Spinner /> : <Link2 aria-hidden="true" />}
              {t("rsvpCreate")}
            </Button>
          </div>
        )}
      </StepSection>

      <StepSection title={t("listTitle")} description={t("listText")}>
        <p className="rounded-lg bg-status-warning-bg/40 px-3 py-2 text-xs text-neutral-700">{t("dietaryNotice")}</p>
        <div className="flex flex-col gap-2">
          <Textarea
            value={paste}
            rows={4}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={t("pastePlaceholder")}
            aria-label={t("paste")}
            className="min-h-24 font-mono text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={addPasted} disabled={busy || !paste.trim()}>
              {busy ? <Spinner /> : <Plus aria-hidden="true" />}
              {t("add", { n: parseGuestList(paste).length })}
            </Button>
            <span className="text-xs text-muted-foreground">{t("pasteHint")}</span>
          </div>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-neutral-50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-2 py-2 font-medium">{t("name")}</th>
                  <th className="px-2 py-2 font-medium">{t("group")}</th>
                  <th className="w-16 px-2 py-2 font-medium">{t("plusOnes")}</th>
                  <th className="px-2 py-2 font-medium">{t("dietaryShort")}</th>
                  <th className="w-32 px-2 py-2 font-medium">{t("rsvp")}</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => (
                  <tr key={g.id} className="border-t border-border">
                    <td className="px-1 py-1">
                      <Input
                        value={g.name}
                        maxLength={120}
                        onChange={(e) => edit(g, { name: e.target.value })}
                        onBlur={(e) => e.target.value.trim() && save(g, { name: e.target.value.trim() })}
                        aria-label={t("name")}
                        className="h-8"
                      />
                      {g.source === "rsvp" ? <span className="px-1 text-[11px] text-muted-foreground">{t("viaLink")}</span> : null}
                    </td>
                    <td className="px-1 py-1">
                      <Input value={g.group ?? ""} maxLength={80} onChange={(e) => edit(g, { group: e.target.value })} onBlur={(e) => save(g, { group: e.target.value })} aria-label={t("group")} className="h-8" />
                    </td>
                    <td className="px-1 py-1">
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        value={g.plus_ones}
                        onChange={(e) => save(g, { plus_ones: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })}
                        aria-label={t("plusOnes")}
                        className="h-8"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <Input value={g.dietary ?? ""} maxLength={200} onChange={(e) => edit(g, { dietary: e.target.value })} onBlur={(e) => e.target.value !== (expose.guest_list?.find((x) => x.id === g.id)?.dietary ?? "") && save(g, { dietary: e.target.value })} aria-label={t("dietaryShort")} className="h-8" />
                      {g.dietary_consent ? <span className="px-1 text-[11px] text-muted-foreground">{t("consented")}</span> : null}
                    </td>
                    <td className="px-1 py-1">
                      <SelectField value={g.rsvp} onChange={(v) => v && save(g, { rsvp: v as Rsvp })} options={RSVPS.map((r) => ({ value: r, label: t(`status.${r}`) }))} aria-label={t("rsvp")} />
                    </td>
                    <td className="px-1 py-1">
                      <button type="button" onClick={() => run(() => api.deleteGuest(expose.id, g.id))} aria-label={t("remove", { name: g.name })} className="grid size-8 place-items-center rounded-md hover:bg-neutral-100">
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" aria-hidden="true" /> {t("empty")}
          </p>
        )}
      </StepSection>

      <StepSection title={t("seatingTitle")} description={t("seatingText")}>
        <DataFieldGroup defs={[F.table_size]} columns={3} />
        <p className="text-sm text-muted-foreground">
          {rows.length
            ? t("seatingSummary", { seats: counts.seats, tables: tables.length })
            : tables.length
              ? t("seatingDraft", { tables: tables.length })
              : t("seatingNone")}
        </p>
      </StepSection>
    </div>
  );
}
