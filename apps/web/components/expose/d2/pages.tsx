import type { CSSProperties } from "react";
import type { ExposeFile } from "@/lib/types";
import type { ExposeModel } from "@/lib/expose/model";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { Heading } from "../Heading";
import { Photo } from "../Photo";
import { BrokerMark } from "../BrokerMark";
import { ExposeMap } from "../ExposeMap";
import { Frame } from "./Frame";
import { ContentPage, FactList, Ph, Stats, TitleBlock } from "./parts";
import { leadAndBody, lengthClass, pageDesign, pickPhoto } from "./helpers";
import { budgetOf, descriptionCapacity, factsNeed, headingWidth, leadScale, mapHeight } from "@/lib/expose/budget";
import { optionLabel } from "@/lib/expose/strings";

interface Common {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/* ---------- cover ---------- */
export function Cover({ model, pageNo, total, watermark }: Common) {
  const d = model.design!;
  const place = model.venueLine ?? model.cityLine;
  const title = model.title || model.tx("misc.no_data");
  const photo2 = d.cover.variant === "type" ? (model.coverUrl ?? model.photoUrls[0] ?? null) : model.coverUrl;
  return (
    <Frame
      model={model}
      kind="cover"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      chrome={false}
      raw
      extra={{ "data-variant": d.cover.variant }}
    >
      <div className="x2-cover" data-variant={d.cover.variant} data-tone={d.cover.tone} data-align={d.cover.align} data-len={lengthClass(title, headingWidth(d))}>
        <div className="x2-c-photo" data-b="photo">
          <Photo src={photo2} />
        </div>
        <div className="x2-c-text">
          <div className="x2-c-top">
            <span className="x2-c-eyebrow" data-b="eyebrow">
              {model.bookLabel}
              {place ? ` · ${place}` : ""}
            </span>
            <Heading as="h1" className="x2-c-title" data-b="title">
              {title}
            </Heading>
          </div>
          <div className="x2-c-bottom">
            <div className="x2-c-rule" />
            {model.stats.length > 0 ? (
              <div className="x2-c-facts" data-b="stats">
                {model.stats.map((f) => (
                  <div key={f.key}>
                    <b>{f.value}</b>
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {d.cover.mark !== false && (model.brand.logoUrl || model.brand.company || model.brand.name) ? (
          <div className="x2-c-mark" data-b="mark">
            <BrokerMark brand={model.brand} />
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

/* ---------- at a glance (facts) ---------- */
export function Facts({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  const need = factsNeed(pd, b, { facts: model.facts.length, stats: model.stats.length, price: false }) + (model.vibe ? 30 : 0);
  const photo = pd.pages.compose !== "overlay" && need + b.photo > b.body ? null : pickPhoto(model, pageNo);
  return (
    <ContentPage
      model={model}
      kind="facts"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.facts")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.facts")}
      photo={photo}
      chapter
    >
      <Stats stats={model.stats} />
      <FactList facts={model.facts} />
      {model.vibe ? (
        <div className="x2-block" data-b="vibe">
          <h3 className="x2-h3">{tx("labels.vibe")}</h3>
          <p className="x2-lead">{model.vibe}</p>
        </div>
      ) : null}
    </ContentPage>
  );
}

/* ---------- planning timeline ---------- */
export function Timeline({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const items = model.timeline.slice(range[0], range[1]);
  const first = range[0] === 0;
  return (
    <ContentPage
      model={model}
      kind="timeline"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.timeline")}
      eyebrow={model.dateLine || model.title || model.bookLabel}
      title={tx("sections.timeline")}
      photo={null}
      chapter={first}
    >
      {first && model.keyDates.length ? (
        <div className="x2-block" data-b="keydates">
          <h3 className="x2-h3">{tx("sections.key_dates")}</h3>
          <dl className="x2-keydates">
            {model.keyDates.map((k, i) => (
              <div key={i}>
                <dt>{k.date}</dt>
                <dd>{k.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      {items.length ? (
        <ol className="x2-checklist" data-b="checklist">
          {items.map((t, i) => (
            <li key={i} data-done={t.done ? "" : undefined}>
              <span className="x2-check" aria-hidden="true" />
              <span className="x2-when">{t.when}</span>
              <span>{t.task}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </ContentPage>
  );
}

/* ---------- budget ---------- */
const DONUT_TONES = ["var(--d-accent)", "var(--d-ink)", "var(--d-dark)", "var(--d-muted)"];

function Donut({ rows }: { rows: { percent: number }[] }) {
  // shares as arcs of one ring; tones step through accent, ink, dark and muted at falling strength
  const r = 15.9155; // circumference 100: an arc's length is its percentage
  // each arc starts where the ones before it end, from twelve o'clock
  const offsets = rows.map((_, i) => 25 - rows.slice(0, i).reduce((n, x) => n + x.percent, 0));
  return (
    <svg viewBox="0 0 42 42" className="x2-donut" aria-hidden="true">
      <circle cx="21" cy="21" r={r} fill="none" stroke="var(--d-line)" strokeWidth="6" />
      {rows.map((row, i) => {
        const dash = `${Math.max(0, row.percent - 0.4)} ${100 - Math.max(0, row.percent - 0.4)}`;
        const el = (
          <circle
            key={i}
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={DONUT_TONES[i % DONUT_TONES.length]}
            strokeOpacity={1 - Math.floor(i / DONUT_TONES.length) * 0.35}
            strokeWidth="6"
            strokeDasharray={dash}
            strokeDashoffset={offsets[i]}
          />
        );
        return el;
      })}
    </svg>
  );
}

export function BudgetPage({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  return (
    <ContentPage
      model={model}
      kind="budget"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.budget")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.budget")}
      photo={null}
      chapter
    >
      <div className="x2-budget" data-b="chart">
        <div className="x2-donut-wrap">
          <Donut rows={model.budget} />
          {model.budgetTotal ? (
            <div className="x2-donut-total">
              <b>{model.budgetTotal}</b>
              <span>{tx("labels.budget")}</span>
            </div>
          ) : null}
        </div>
        <table className="x2-budget-table">
          <tbody>
            {model.budget.map((row, i) => (
              <tr key={i}>
                <td>
                  <span
                    className="x2-swatch"
                    style={{ background: DONUT_TONES[i % DONUT_TONES.length], opacity: 1 - Math.floor(i / DONUT_TONES.length) * 0.35 }}
                  />
                </td>
                <td>
                  <b>{row.category}</b>
                  {row.note ? <span>{row.note}</span> : null}
                </td>
                <td className="x2-num">{`${row.percent.toLocaleString(model.tx.lang)} %`}</td>
                <td className="x2-num">{row.amount ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ContentPage>
  );
}

/* ---------- run-of-show ---------- */
export function Schedule({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const items = model.schedule.slice(range[0], range[1]);
  return (
    <ContentPage
      model={model}
      kind="schedule"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.schedule")}
      eyebrow={model.dateLine || model.title || model.bookLabel}
      title={tx("sections.schedule")}
      photo={null}
      chapter={range[0] === 0}
    >
      <ol className="x2-schedule" data-b="schedule">
        {items.map((x, i) => (
          <li key={i}>
            <span className="x2-time">{x.time}</span>
            <span className="x2-item">{x.item}</span>
            {x.who ? <span className="x2-who">{x.who}</span> : null}
          </li>
        ))}
      </ol>
    </ContentPage>
  );
}

/* ---------- vendors and inquiries ---------- */
export function Vendors({ model, pageNo, total, watermark, range, part }: Common & { range: [number, number]; part: number }) {
  const { tx } = model;
  const inquiries = model.inquiries.slice(range[0], range[1]);
  return (
    <ContentPage
      model={model}
      kind="vendors"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.vendors")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.vendors")}
      photo={null}
      chapter={part === 0}
    >
      {part === 0 && model.vendors.length ? (
        <ul className="x2-vendors" data-b="vendors">
          {model.vendors.map((v, i) => (
            <li key={i}>
              <span className="x2-when">{v.category}</span>
              <span>
                <b>{v.name ?? tx("misc.vendor_open")}</b>
                {v.note ? ` · ${v.note}` : ""}
              </span>
              <span className="x2-tag" data-on={v.booked ? "" : undefined}>
                {v.booked ? tx("misc.booked") : tx("misc.open")}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {inquiries.length ? (
        <div className="x2-inquiries" data-b="inquiries">
          {part === 0 ? <h3 className="x2-h3">{tx("sections.inquiries")}</h3> : null}
          {inquiries.map((x, i) => (
            <article key={i} className="x2-inquiry">
              <p className="x2-when">{optionLabel(tx, "vendorCategories", x.category)}</p>
              <p className="x2-subject">{x.subject}</p>
              {x.body.split(/\n+/).map((para, j) => (
                <p key={j}>{para}</p>
              ))}
            </article>
          ))}
        </div>
      ) : null}
    </ContentPage>
  );
}

/* ---------- seating chart ---------- */
export function Seating({ model, pageNo, total, watermark, range, part }: Common & { range: [number, number]; part: number }) {
  const { tx, counts } = model;
  const tables = model.tables.slice(range[0], range[1]);
  const named = model.guests.length > 0;
  return (
    <ContentPage
      model={model}
      kind="seating"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.seating")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.seating")}
      photo={null}
      chapter={part === 0}
    >
      {part === 0 ? (
        <p className="x2-note" data-b="summary">
          {named
            ? tx("misc.seating_summary", { seats: counts.seats, tables: model.tables.length, yes: counts.yes, pending: counts.pending })
            : tx("misc.seating_draft", { seats: model.tables.reduce((n, t) => n + t.seats.length, 0), tables: model.tables.length })}
          {counts.dietary.length ? ` ${tx("misc.dietary")}: ${counts.dietary.map((x) => `${x.label} (${x.count})`).join(", ")}.` : ""}
        </p>
      ) : null}
      <div className="x2-tables" data-b="tables" data-named={named ? "" : undefined}>
        {tables.map((t) => (
          <figure key={t.no} className="x2-table">
            <div className="x2-table-ring">
              <span>{t.no}</span>
            </div>
            {named ? (
              <ul>
                {t.seats.map((s, i) => (
                  <li key={i}>{s.label}</li>
                ))}
                {Array.from({ length: t.capacity - t.seats.length }, (_, i) => (
                  <li key={`free-${i}`} className="x2-free">
                    {tx("misc.free_seat")}
                  </li>
                ))}
              </ul>
            ) : (
              <figcaption>{tx("misc.seats", { n: t.seats.length })}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </ContentPage>
  );
}

/* ---------- description ---------- */
export function Description({ model, pageNo, total, watermark, text, part }: Common & { text: string; part: number }) {
  const { tx } = model;
  const { lead, body } = leadAndBody(text);
  const pd = pageDesign(model, pageNo);
  const b = budgetOf(pd);
  // overlay pages always carry their photo: it is the page background, not a block that competes for room
  const leadChars = lead?.length ?? 0;
  const photoOk = pd.pages.compose === "overlay" || (part === 0 && text.length <= descriptionCapacity(pd, b, true, leadChars));
  return (
    <ContentPage
      model={model}
      kind="description"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.description")}
      eyebrow={model.title || model.bookLabel}
      title={tx("sections.description")}
      photo={photoOk ? pickPhoto(model, pageNo + 1) : null}
      chapter={part === 0}
      fill={part === 0 && text.length < descriptionCapacity(pd, b, photoOk, leadChars) * 0.4 ? "sparse" : undefined}
    >
      {lead ? (
        <p className="x2-lead" data-b="lead" style={{ "--lead-k": leadScale(pd, leadChars).toFixed(3) } as CSSProperties}>
          {lead}
        </p>
      ) : null}
      <div className="x2-text" data-b="body">
        {body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </ContentPage>
  );
}

/* ---------- gallery ---------- */
export function Gallery({ model, pageNo, total, watermark, files }: Common & { files: ExposeFile[] }) {
  const { tx } = model;
  return (
    <Frame model={model} kind="gallery" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.gallery")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.bookLabel} title={tx("sections.gallery")} />
      <div className="x2-gallery" data-n={Math.min(files.length, 4)} data-b="gallery">
        {files.map((f) => (
          <figure key={f.id}>
            <Photo src={f.url} />
          </figure>
        ))}
      </div>
    </Frame>
  );
}

import { chapterNumber } from "./helpers";

function TitleOnly({ model, pageNo, eyebrow, title }: { model: ExposeModel; pageNo: number; eyebrow?: string | null; title: string }) {
  const no = model.design!.frame.title === "number" ? chapterNumber(model, pageNo) : null;
  return <TitleBlock eyebrow={eyebrow} title={title} no={no} />;
}

/* ---------- floor plan ---------- */
export function Floorplan({ model, pageNo, total, watermark, file }: Common & { file: ExposeFile }) {
  const { tx } = model;
  return (
    <Frame model={model} kind="floorplan" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.floorplan")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={model.title || model.bookLabel} title={tx("sections.floorplan")} />
      <div className="x2-plan" data-b="plan">
        <div className="x2-plan-frame">
          { }
          <img src={file.url} alt="" draggable={false} crossOrigin="anonymous" />
        </div>
        <p className="x2-note">{tx("misc.floorplan_note")}</p>
      </div>
    </Frame>
  );
}

/* ---------- location ---------- */
export function Location({
  model, pageNo, total, watermark, region, text, part = 0,
}: Common & { region?: string; text?: string | null; part?: number }) {
  const { tx } = model;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  // `text` undefined: the whole location text (no pagination); a continuation page carries text only
  const shown = text === undefined ? model.locationText : text;
  const location = part === 0 ? model.location : null;
  const groups = part === 0 ? model.locationGroups : [];
  return (
    <Frame model={model} kind="location" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.location")}>
      <TitleOnly model={model} pageNo={pageNo} eyebrow={place || model.title || model.bookLabel} title={tx("sections.location")} />
      {location ? (
        <div className="x2-map" data-b="map" style={{ minHeight: `${mapHeight(shown?.length ?? 0, groups.length)}mm` }}>
          <div className="xp-map">
            <ExposeMap
              location={location}
              hideAddress={model.hideAddress}
              language={tx.lang}
              region={region}
              credit={tx("misc.map_attribution")}
              approxLabel={tx("misc.map_approx")}
            />
          </div>
        </div>
      ) : null}
      {shown ? (
        <p className="x2-text" data-b="body" style={{ columnWidth: "78mm" }}>
          {shown}
        </p>
      ) : null}
      {groups.length > 0 ? (
        <div className="x2-groups" data-b="groups">
          {groups.map((g) => (
            <div key={g.key} className="x2-group">
              <Heading as="h3">
                <span className="xp-dot" style={{ background: CATEGORY_COLOR_VAR[g.key] }} />
                {g.label}
              </Heading>
              <ul>
                {g.items.map((i, idx) => (
                  <li key={idx}>
                    <span>{i.name}</span>
                    <span>{i.distance}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </Frame>
  );
}

/* ---------- contact ---------- */
export function Contact({ model, pageNo, total, watermark }: Common) {
  const { tx, brand } = model;
  const rows: [string, string | null][] = [
    [tx("misc.phone"), brand.phone],
    [tx("misc.email"), brand.email],
    [tx("misc.web"), brand.website],
  ];
  return (
    <Frame model={model} kind="contact" pageNo={pageNo} total={total} watermark={watermark} label={tx("sections.contact")} tone="dark">
      <div className="x2-content x2-contact">
        <span className="x2-eyebrow" data-b="eyebrow">
          {tx("sections.contact")}
        </span>
        <div className="x2-person" data-b="person">
          {brand.photoUrl ? (
            <div className="xp-avatar">
              <Photo src={brand.photoUrl} />
            </div>
          ) : null}
          <div>
            <Heading as="h2" className="x2-title">
              {brand.name || brand.company || tx("misc.no_data")}
            </Heading>
            {brand.name && brand.company ? <p style={{ color: "var(--d-muted)", marginTop: "1.5mm" }}>{brand.company}</p> : null}
          </div>
        </div>
        {/* a long personal line is set smaller so the contact details below keep their place */}
        <p
          className="x2-lead"
          data-b="lead"
          style={{ maxWidth: "130mm", fontSize: (model.contactText?.length ?? 0) > 220 ? "calc(var(--d-lead) * 0.8)" : undefined }}
        >
          {model.contactText ?? tx("misc.contact_intro")}
        </p>
        <dl className="x2-contact-list" data-b="contact">
          {rows
            .filter((r): r is [string, string] => !!r[1])
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div data-b="mark" style={{ marginTop: "auto" }}>
          <BrokerMark brand={brand} />
        </div>
      </div>
    </Frame>
  );
}

/* ---------- rhythm pages ---------- */
export function Statement({ model, pageNo, total, watermark, text }: Common & { text: string }) {
  const q = text.length < 70 ? "xl" : text.length < 120 ? "lg" : text.length < 180 ? "md" : "sm";
  return (
    <Frame model={model} kind="statement" pageNo={pageNo} total={total} watermark={watermark} tone="dark" label={model.title}>
      <div className="x2-content x2-statement" data-q={q}>
        <span className="x2-qmark" aria-hidden="true">
          “
        </span>
        <blockquote className="x2-quote" data-b="quote">
          {text}
        </blockquote>
        <p className="x2-attrib">{model.title}</p>
      </div>
    </Frame>
  );
}

export function PhotoPage({ model, pageNo, total, watermark, url, caption }: Common & { url: string; caption: string | null }) {
  return (
    <Frame model={model} kind="photo" pageNo={pageNo} total={total} watermark={watermark} raw label={model.title}>
      <div className="x2-photo x2-fullphoto" data-b="photo">
        <Photo src={url} />
      </div>
      {caption ? (
        <p className="x2-caption" data-b="caption">
          {caption}
        </p>
      ) : null}
    </Frame>
  );
}

export function Opener({
  model, pageNo, total, watermark, title, number, url, text,
}: Common & { title: string; number: string; url: string | null; text: string | null }) {
  return (
    <Frame model={model} kind="opener" pageNo={pageNo} total={total} watermark={watermark} raw label={model.title}>
      <div className="x2-photo x2-fullphoto" data-b="photo">
        <Photo src={url} />
      </div>
      <div className="x2-opener" data-b="title">
        <span className="x2-no">{number}</span>
        <Heading as="h2" className="x2-title">
          {title}
        </Heading>
        {text ? <p>{text}</p> : null}
      </div>
    </Frame>
  );
}

void Ph;
