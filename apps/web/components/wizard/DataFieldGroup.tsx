"use client";

import { useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { SelectField, type SelectOption } from "@/components/common/SelectField";
import { UnitInput } from "@/components/common/UnitInput";
import { Textarea } from "@/components/ui/textarea";
import { useWizard } from "@/lib/wizard/context";
import {
  dataToForm,
  fieldShown,
  inputToPatch,
  isRequiredPath,
  validateInput,
  type FieldDef,
} from "@/lib/wizard/fields";
import { isMissingKey } from "@/lib/expose/fields";
import { useFieldErrorMessage } from "@/lib/queries";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { optionLabel } from "@/lib/expose/strings";
import { COUNTRIES } from "@/lib/expose/units";
import { CURRENCIES, PACES, TRAVEL_STYLES } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FieldWithSourceBadge } from "./FieldWithSourceBadge";

const OPTION_CODES: Record<string, readonly string[]> = {
  styles: TRAVEL_STYLES,
  paces: PACES,
  countries: COUNTRIES,
  currencies: CURRENCIES,
};
const CURRENCY_SYMBOL: Record<string, string> = { EUR: "€", GBP: "£", USD: "$", CHF: "CHF" };

const TIME = /^\d{2}:\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A group of trip fields bound to the wizard draft (react-hook-form + zod).
 * Every valid change updates the live preview immediately and is auto-saved.
 */
export function DataFieldGroup({
  defs,
  columns = 2,
  className,
}: {
  defs: FieldDef[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const t = useTranslations("wizard.fields");
  const tx = useExposeStrings();
  const fe = useFieldErrorMessage();
  const { expose, required, optional, readOnly, update, version } = useWizard();

  const schema = useMemo(
    () =>
      z.object(
        Object.fromEntries(
          defs.map((d) => [
            d.name,
            z.string().superRefine((v, ctx) => {
              const code = validateInput(d, v);
              if (code) ctx.addIssue({ code: "custom", message: code });
            }),
          ]),
        ),
      ),
    [defs],
  );

  const form = useForm<Record<string, string>>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: dataToForm(defs, expose.data),
  });

  // server data replaced the draft (PDF import, job result): reload the form
  useEffect(() => {
    form.reset(dataToForm(defs, expose.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  useEffect(() => {
    const sub = form.watch((values, { name }) => {
      if (!name) return;
      const def = defs.find((d) => d.name === name);
      if (!def) return;
      const patch = inputToPatch(def, values[name] ?? "");
      if (patch) update({ data: patch });
    });
    return () => sub.unsubscribe();
  }, [form, defs, update]);

  const optionsFor = (d: FieldDef, current: string): SelectOption[] => {
    const opts: SelectOption[] = (OPTION_CODES[d.options ?? ""] ?? []).map((c) => ({ value: c, label: optionLabel(tx, d.options!, c) }));
    if (current && !opts.some((o) => o.value === current)) opts.push({ value: current, label: current });
    return opts;
  };

  const shown = defs.filter((d) => fieldShown(d, required, optional, expose.data));
  const cols = columns === 1 ? "" : columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";

  return (
    <fieldset disabled={readOnly} className={cn("grid min-w-0 gap-4 border-0 p-0", cols, className)}>
      {shown.map((d) => {
        const id = `f-${d.name}`;
        const missing = isMissingKey(expose.missing_required, d.path);
        const req = isRequiredPath(d.path, required);
        const err = fe(form.formState.errors[d.name]?.message as string | undefined);
        const warn = missing && "border-status-warning bg-status-warning-bg/40";
        return (
          <FieldWithSourceBadge
            key={d.name}
            label={t(d.name as never)}
            htmlFor={id}
            required={req}
            missing={missing}
            error={err}
            source={expose.field_sources[d.path]}
            hint={t.has(`${d.name}Hint` as never) ? t(`${d.name}Hint` as never) : undefined}
            className={d.wide ? "sm:col-span-full" : undefined}
          >
            {d.kind === "select" ? (
              <Controller
                control={form.control}
                name={d.name}
                render={({ field }) => (
                  <SelectField
                    id={id}
                    value={field.value || null}
                    onChange={field.onChange}
                    options={optionsFor(d, field.value)}
                    placeholder={t("choose")}
                    invalid={!!err}
                    className={cn(warn)}
                  />
                )}
              />
            ) : d.kind === "int" || d.kind === "number" ? (
              <UnitInput
                id={id}
                inputMode={d.kind === "int" ? "numeric" : "decimal"}
                unit={d.money ? CURRENCY_SYMBOL[expose.data.currency ?? "EUR"] : undefined}
                aria-invalid={!!err || undefined}
                aria-describedby={err ? `${id}-error` : undefined}
                className={cn(warn)}
                {...form.register(d.name)}
              />
            ) : d.kind === "textarea" ? (
              <Textarea
                id={id}
                rows={4}
                maxLength={2000}
                placeholder={t.has(`${d.name}Placeholder` as never) ? t(`${d.name}Placeholder` as never) : undefined}
                aria-invalid={!!err || undefined}
                className={cn("min-h-24", warn)}
                {...form.register(d.name)}
              />
            ) : (
              <Input
                id={id}
                // a time picker for HH:MM values; anything else an import brought ("after 3 pm") stays editable as text
                type={
                  d.kind === "time" && (TIME.test(form.getValues(d.name) ?? "") || !form.getValues(d.name))
                    ? "time"
                    : d.kind === "date" && (DATE.test(form.getValues(d.name) ?? "") || !form.getValues(d.name))
                      ? "date"
                      : "text"
                }
                placeholder={t.has(`${d.name}Placeholder` as never) ? t(`${d.name}Placeholder` as never) : undefined}
                autoComplete={d.autoComplete}
                aria-invalid={!!err || undefined}
                className={cn(warn)}
                {...form.register(d.name)}
              />
            )}
          </FieldWithSourceBadge>
        );
      })}
    </fieldset>
  );
}
