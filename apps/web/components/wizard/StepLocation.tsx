"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { FIELD_DEFS as F } from "@/lib/wizard/fields";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { DataFieldGroup } from "./DataFieldGroup";
import { LocationList } from "./LocationList";
import { MapPanel } from "./MapPanel";
import { StepSection } from "./StepSection";
import { FavouritesEditor } from "./FavouritesEditor";

const ADDRESS = [F.street, F.number, F.zip, F.city, F.country];
const MAX_ANALYSES = 2;

/** Step 2, the neighbourhood: address, privacy toggle, amenity analysis (max. 2 per book), map, the host's favourites. */
export function StepLocation() {
  const t = useTranslations("wizard.location");
  const errMsg = useErrorMessage();
  const { expose, readOnly, update, flush, refresh } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  const a = expose.data.address ?? {};
  const hasAddress = !!(a.city || a.street);
  const left = expose.location_analyses_left;
  const canAnalyze = hasAddress && left > 0 && !readOnly && !busy;

  const [editing, setEditing] = useState(false);
  const edit = async (fn: () => Promise<unknown>) => {
    setEditing(true);
    try {
      await flush();
      await fn();
      await refresh();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setEditing(false);
    }
  };

  const analyze = async () => {
    setError(null);
    setBusy(true);
    try {
      await flush();
      const { job_id } = await api.analyzeLocation(expose.id);
      await waitForJob(job_id);
      await refresh();
      toast.success(t("done"));
    } catch (e) {
      setError(errMsg(e));
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("addressTitle")} description={t("addressText")}>
        <DataFieldGroup defs={ADDRESS} />
        <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-4">
          <Switch
            id="hide-address"
            checked={expose.hide_address}
            disabled={readOnly}
            onCheckedChange={(v) => update({ hide_address: v })}
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="hide-address">{t("hideAddress")}</Label>
            <p className="text-xs text-muted-foreground">{t("hideAddressHint")}</p>
          </div>
        </div>
      </StepSection>

      <StepSection title={t("analysisTitle")} description={t("analysisText")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={analyze} disabled={!canAnalyze}>
            {busy ? <Spinner /> : <MapPin aria-hidden="true" />}
            {busy ? t("analyzing") : expose.location ? t("reanalyze") : t("analyze")}
          </Button>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {t("remaining", { left, max: MAX_ANALYSES })}
          </span>
        </div>
        {!hasAddress ? <p className="text-sm text-status-warning">{t("needAddress")}</p> : null}
        {left <= 0 ? <p className="text-sm text-muted-foreground">{t("limitReached")}</p> : null}
        {error ? <ErrorBanner message={error} /> : null}
      </StepSection>

      {expose.location ? (
        <StepSection title={t("resultTitle")}>
          <p className="text-sm text-muted-foreground">{t("editHint")}</p>
          <MapPanel location={expose.location} hideAddress={expose.hide_address} region={expose.region} highlight={highlight} />
          <LocationList
            location={expose.location}
            highlight={highlight}
            onHighlight={setHighlight}
            editable={!readOnly}
            busy={editing}
            onRemove={(id) => edit(() => api.removeLocationItem(expose.id, id))}
            onAdd={(item) => edit(() => api.addLocationItem(expose.id, item))}
          />
        </StepSection>
      ) : null}

      <StepSection title={t("favouritesTitle")} description={t("favouritesText")}>
        <FavouritesEditor />
      </StepSection>
    </div>
  );
}
