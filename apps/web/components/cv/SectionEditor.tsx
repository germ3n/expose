"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/common/Spinner";
import { LIMITS, type CvData, type Section } from "@/lib/cv/types";

/** Lists are edited as plain text. Bullets (one per line) are kept as typed, blanks are dropped when the page is
 *  drawn. Skills (comma-separated) are stored clean; SkillItems keeps the text as typed while it is being edited. */
const lines = (v: string, max: number) => v.split("\n").slice(0, max).map((x) => x.slice(0, LIMITS.line));
const commas = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim().slice(0, LIMITS.text))
    .filter(Boolean)
    .slice(0, LIMITS.skillItems);

/** Edit one section of the CV, plus "draft with AI" from a few notes (every section except contact details). */
export function SectionEditor({
  cv,
  section,
  onChange,
  onDraft,
  drafting,
  photoUrl,
  onPhoto,
  photoBusy,
}: {
  cv: CvData;
  section: Section;
  onChange: (next: CvData) => void;
  onDraft: (notes: string) => void;
  drafting: boolean;
  photoUrl: string | null;
  /** Upload a new portrait, or remove it with `null`. */
  onPhoto: (file: File | null) => void;
  photoBusy: boolean;
}) {
  const t = useTranslations("cv.editor");
  const [notes, setNotes] = useState("");
  const set = (patch: Partial<CvData>) => onChange({ ...cv, ...patch });
  const text = (key: "full_name" | "title" | "email" | "phone" | "location" | "website" | "linkedin", type = "text") => (
    <Field label={t(key)}>
      <Input type={type} maxLength={key === "phone" ? 60 : LIMITS.text} value={cv[key] ?? ""} placeholder={t(`${key}Ph`)} onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );
  /** Replace row `i` of a list field. */
  function patch<K extends "experience" | "education" | "skills" | "languages" | "extras">(key: K, i: number, row: Partial<CvData[K][number]>) {
    set({ [key]: cv[key].map((x, j) => (j === i ? { ...x, ...row } : x)) } as Partial<CvData>);
  }
  function remove(key: "experience" | "education" | "skills" | "languages" | "extras", i: number) {
    set({ [key]: cv[key].filter((_, j) => j !== i) } as Partial<CvData>);
  }

  return (
    <div className="flex flex-col gap-5">
      {section === "contact" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("full_name")}
          {text("title")}
          {text("email", "email")}
          {text("phone", "tel")}
          {text("location")}
          {text("website")}
          {text("linkedin")}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium">{t("photo")}</span>
            <div className="flex items-center gap-4">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-neutral-100 text-neutral-400">
                {photoBusy ? (
                  <Spinner />
                ) : photoUrl ? (
                  <img src={photoUrl} alt="" className="size-full object-cover" />
                ) : (
                  <ImagePlus className="size-6" aria-hidden="true" />
                )}
              </div>
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap gap-2">
                  <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer", photoBusy && "pointer-events-none opacity-50")}>
                    {photoUrl ? t("photoChange") : t("photoAdd")}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={photoBusy}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) onPhoto(f);
                      }}
                    />
                  </label>
                  {photoUrl ? (
                    <Button variant="ghost" size="sm" disabled={photoBusy} onClick={() => onPhoto(null)}>
                      {t("photoRemove")}
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">{t("photoHint")}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {section === "summary" ? (
        <Field label={t("summary")}>
          <Textarea rows={6} maxLength={LIMITS.summary} value={cv.summary ?? ""} placeholder={t("summaryPh")} onChange={(e) => set({ summary: e.target.value })} />
        </Field>
      ) : null}

      {section === "experience" ? (
        <>
          {cv.experience.map((e, i) => (
            <Card key={i} label={t("job", { n: i + 1 })} removeLabel={t("remove")} onRemove={() => remove("experience", i)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("role")}>
                  <Input maxLength={LIMITS.text} value={e.role ?? ""} placeholder={t("rolePh")} onChange={(ev) => patch("experience", i, { role: ev.target.value })} />
                </Field>
                <Field label={t("company")}>
                  <Input maxLength={LIMITS.text} value={e.company ?? ""} placeholder={t("companyPh")} onChange={(ev) => patch("experience", i, { company: ev.target.value })} />
                </Field>
                <Field label={t("place")}>
                  <Input maxLength={LIMITS.text} value={e.location ?? ""} placeholder={t("placePh")} onChange={(ev) => patch("experience", i, { location: ev.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("from")}>
                    <Input maxLength={LIMITS.text} value={e.start ?? ""} placeholder={t("fromPh")} onChange={(ev) => patch("experience", i, { start: ev.target.value })} />
                  </Field>
                  <Field label={t("to")}>
                    <Input maxLength={LIMITS.text} value={e.end ?? ""} placeholder={t("toPh")} onChange={(ev) => patch("experience", i, { end: ev.target.value })} />
                  </Field>
                </div>
              </div>
              <Field label={t("bullets")} hint={t("bulletsHint")}>
                <Textarea rows={4} value={(e.bullets ?? []).join("\n")} placeholder={t("bulletsPh")} onChange={(ev) => patch("experience", i, { bullets: lines(ev.target.value, LIMITS.bullets) })} />
              </Field>
            </Card>
          ))}
          <Add onClick={() => set({ experience: [...cv.experience, {}] })}>{t("addJob")}</Add>
        </>
      ) : null}

      {section === "education" ? (
        <>
          {cv.education.map((e, i) => (
            <Card key={i} label={t("school", { n: i + 1 })} removeLabel={t("remove")} onRemove={() => remove("education", i)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("degree")}>
                  <Input maxLength={LIMITS.text} value={e.degree ?? ""} placeholder={t("degreePh")} onChange={(ev) => patch("education", i, { degree: ev.target.value })} />
                </Field>
                <Field label={t("institution")}>
                  <Input maxLength={LIMITS.text} value={e.school ?? ""} placeholder={t("institutionPh")} onChange={(ev) => patch("education", i, { school: ev.target.value })} />
                </Field>
                <Field label={t("place")}>
                  <Input maxLength={LIMITS.text} value={e.location ?? ""} placeholder={t("placePh")} onChange={(ev) => patch("education", i, { location: ev.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("from")}>
                    <Input maxLength={LIMITS.text} value={e.start ?? ""} placeholder="2013" onChange={(ev) => patch("education", i, { start: ev.target.value })} />
                  </Field>
                  <Field label={t("to")}>
                    <Input maxLength={LIMITS.text} value={e.end ?? ""} placeholder="2017" onChange={(ev) => patch("education", i, { end: ev.target.value })} />
                  </Field>
                </div>
              </div>
              <Field label={t("details")}>
                <Input maxLength={LIMITS.line} value={e.details ?? ""} placeholder={t("detailsPh")} onChange={(ev) => patch("education", i, { details: ev.target.value })} />
              </Field>
            </Card>
          ))}
          <Add onClick={() => set({ education: [...cv.education, {}] })}>{t("addSchool")}</Add>
        </>
      ) : null}

      {section === "skills" ? (
        <>
          {cv.skills.map((g, i) => (
            <Row key={i} removeLabel={t("remove")} onRemove={() => remove("skills", i)}>
              <Input className="sm:w-40" maxLength={LIMITS.text} value={g.name ?? ""} aria-label={t("group")} placeholder={t("groupPh")} onChange={(ev) => patch("skills", i, { name: ev.target.value })} />
              <SkillItems items={g.items} label={t("items")} placeholder={t("itemsPh")} onChange={(items) => patch("skills", i, { items })} />
            </Row>
          ))}
          <p className="text-sm text-muted-foreground">{t("itemsHint")}</p>
          <Add onClick={() => set({ skills: [...cv.skills, { name: "", items: [] }] })}>{t("addGroup")}</Add>
        </>
      ) : null}

      {section === "languages" ? (
        <>
          {cv.languages.map((x, i) => (
            <Row key={i} removeLabel={t("remove")} onRemove={() => remove("languages", i)}>
              <Input className="flex-1" maxLength={LIMITS.text} value={x.name} aria-label={t("language")} placeholder={t("languagePh")} onChange={(ev) => patch("languages", i, { name: ev.target.value })} />
              <Input className="sm:w-44" maxLength={LIMITS.text} value={x.level ?? ""} aria-label={t("level")} placeholder={t("levelPh")} onChange={(ev) => patch("languages", i, { level: ev.target.value })} />
            </Row>
          ))}
          <Add onClick={() => set({ languages: [...cv.languages, { name: "", level: "" }] })}>{t("addLanguage")}</Add>
        </>
      ) : null}

      {section === "extras" ? (
        <>
          {cv.extras.map((x, i) => (
            <Row key={i} removeLabel={t("remove")} onRemove={() => remove("extras", i)}>
              <Input className="flex-1" maxLength={LIMITS.text} value={x.title} aria-label={t("extraTitle")} placeholder={t("extraTitlePh")} onChange={(ev) => patch("extras", i, { title: ev.target.value })} />
              <Input className="sm:w-56" maxLength={LIMITS.line} value={x.detail ?? ""} aria-label={t("extraDetail")} placeholder={t("extraDetailPh")} onChange={(ev) => patch("extras", i, { detail: ev.target.value })} />
            </Row>
          ))}
          <Add onClick={() => set({ extras: [...cv.extras, { title: "", detail: "" }] })}>{t("addExtra")}</Add>
        </>
      ) : null}

      {section !== "contact" ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4">
          <label htmlFor="cv-ai-notes" className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4 text-ziegel-500" aria-hidden="true" />
            {t("aiTitle")}
          </label>
          <p className="text-sm text-muted-foreground">{t(`aiHint.${section}`)}</p>
          <Textarea id="cv-ai-notes" rows={3} maxLength={8000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t(`aiPh.${section}`)} />
          <div>
            <Button size="sm" disabled={drafting || notes.trim().length < 3} onClick={() => onDraft(notes)}>
              {drafting ? <Spinner /> : <Sparkles aria-hidden="true" />} {t("draft")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Comma-separated skills. Shows what the person typed (trailing comma, spaces) until the stored list changes
 *  from outside, e.g. after an AI draft. */
function SkillItems({ items, label, placeholder, onChange }: { items: string[]; label: string; placeholder: string; onChange: (items: string[]) => void }) {
  const [raw, setRaw] = useState(items.join(", "));
  const shown = commas(raw).join("\u0000") === items.join("\u0000") ? raw : items.join(", ");
  return (
    <Input
      className="flex-1"
      value={shown}
      aria-label={label}
      placeholder={placeholder}
      onChange={(ev) => {
        setRaw(ev.target.value);
        onChange(commas(ev.target.value));
      }}
    />
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function Card({ label, removeLabel, onRemove, children }: { label: string; removeLabel: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{label}</span>
        <Button variant="ghost" size="icon" aria-label={removeLabel} title={removeLabel} onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      {children}
    </div>
  );
}

function Row({ removeLabel, onRemove, children }: { removeLabel: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row">{children}</div>
      <Button variant="ghost" size="icon" aria-label={removeLabel} title={removeLabel} onClick={onRemove}>
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}

function Add({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="outline" size="sm" className="w-fit" onClick={onClick}>
      <Plus aria-hidden="true" /> {children}
    </Button>
  );
}
