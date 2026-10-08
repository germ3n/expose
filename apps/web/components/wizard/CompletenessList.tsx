"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useWizard } from "@/lib/wizard/context";
import { computeCompleteness, stepForField } from "@/lib/expose/fields";
import { FIELD_DEFS } from "@/lib/wizard/fields";

/** Missing required fields and recommendations, each linking to the step that fixes it. */
export function CompletenessList() {
  const t = useTranslations("wizard.review.complete");
  const tf = useTranslations("wizard.fields");
  const { expose, required } = useWizard();
  const c = computeCompleteness(expose, required);
  const linkClass = "font-medium underline underline-offset-2";

  return (
    <section aria-labelledby="complete-h" className="flex flex-col gap-3">
      <h3 id="complete-h" className="text-lg">
        {t("title")}
      </h3>
      {c.complete ? (
        <p className="flex items-center gap-2 text-sm text-status-success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t("allGood")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {c.missingRequired.map((k) => (
            <li key={k} className="flex items-start gap-2 rounded-lg bg-status-warning-bg px-3 py-2 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-warning" aria-hidden="true" />
              <span>
                {t("missing", { field: tf((Object.values(FIELD_DEFS).find((d) => d.path === k)?.name ?? k) as never) })}{" "}
                <Link href={`/wizard/${expose.id}/${stepForField(k)}`} className={linkClass}>
                  {t("goToStep", { n: stepForField(k) })}
                </Link>
              </span>
            </li>
          ))}
        </ul>
      )}
      {c.hints.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {c.hints.map((h) => (
            <li key={h.id} className="flex items-start gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-neutral-500" aria-hidden="true" />
              <span>
                {t(`hints.${h.id}`)}{" "}
                <Link href={`/wizard/${expose.id}/${h.step}`} className={linkClass}>
                  {t("goToStep", { n: h.step })}
                </Link>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
