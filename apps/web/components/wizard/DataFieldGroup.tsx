"use client";

import { useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { SelectField, type SelectOption } from "@/components/common/SelectField";
import { UnitInput } from "@/components/common/UnitInput";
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
import {
  CERTIFICATE_TYPES,
  CONDITIONS,
  ENERGY_CARRIERS,
  HEATING_TYPES,
  PROPERTY_TYPES,
} from "@/lib/expose/strings";
import { cn } from "@/lib/utils";
import { FieldWithSourceBadge } from "./FieldWithSourceBadge";

const OPTION_CODES: Record<string, readonly string[]> = {
  propertyTypes: PROPERTY_TYPES,
  conditions: CONDITIONS,
  heatingTypes: HEATING_TYPES,
  carriers: ENERGY_CARRIERS,
  certificates: CERTIFICATE_TYPES,
  marketing: ["sale", "rent"],
};

/**
 * A group of exposé data fields bound to the wizard draft (react-hook-form + zod).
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
  const { expose, required, optional, region, readOnly, update, version } = useWizard();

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

  const currency = region?.currency ?? "EUR";
  const areaUnit = /ft/i.test(region?.area_unit ?? "") ? "sq ft" : "m²";
  const unitFor = (d: FieldDef) =>
    d.unit === "currency" ? currency : d.unit === "area" ? areaUnit : d.unit === "kwh" ? "kWh/m²a" : undefined;

  const optionsFor = (d: FieldDef, current: string): SelectOption[] => {
    let opts: SelectOption[];
    if (d.options === "energyClasses") {
      opts = (region?.energy_classes ?? []).map((c) => ({ value: c, label: c }));
    } else if (d.options === "marketing") {
      opts = (OPTION_CODES.marketing as string[]).map((c) => ({ value: c, label: tx(`labels.marketing_${c}`) }));
    } else {
      opts = (OPTION_CODES[d.options ?? ""] ?? []).map((c) => ({ value: c, label: optionLabel(tx, d.options!, c) }));
    }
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
            className={d.name === "title" || d.name === "street" || d.name === "commission" ? "sm:col-span-full" : undefined}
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
            ) : d.kind === "number" || d.kind === "int" ? (
              <UnitInput
                id={id}
                inputMode="decimal"
                unit={unitFor(d)}
                aria-invalid={!!err || undefined}
                aria-describedby={err ? `${id}-error` : undefined}
                className={cn(warn)}
                {...form.register(d.name)}
              />
            ) : (
              <Input
                id={id}
                type={d.kind === "date" ? "date" : "text"}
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
