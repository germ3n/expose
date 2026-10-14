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
  const place = [model.destination, model.dateLine].filter(Boolean).join(" · ") || null;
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
  const need = factsNeed(pd, b, { facts: model.facts.length, stats: model.stats.length, price: false }) + model.keyDates.length * 7 + (model.interests ? 24 : 0);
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
      {model.interests ? (
        <div className="x2-block" data-b="interests">
          <h3 className="x2-h3">{tx("labels.interests")}</h3>
          <p>{model.interests}</p>
        </div>
      ) : null}
      {model.keyDates.length ? (
        <div className="x2-block" data-b="bookings">
          <h3 className="x2-h3">{tx("sections.bookings")}</h3>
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
    </ContentPage>
  );
}

/* ---------- a day (or two short ones) ---------- */
export function Day({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const days = model.days.slice(range[0], range[1]);
  const first = days[0];
  const single = days.length === 1;
  const pd = pageDesign(model, pageNo);
  const chars = days.reduce((n, d) => n + d.stops.reduce((m, s) => m + s.text.length + 40, 0), 0);
  const photo = single && (chars < 700 || pd.pages.compose === "overlay") ? pickPhoto(model, pageNo + first.no) : null;
  return (
    <ContentPage
      model={model}
      kind="day"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.days")}
      eyebrow={single ? first.dateLine || tx("misc.day_no", { n: first.no }) : model.destination || model.bookLabel}
      title={single ? first.title || tx("misc.day_no", { n: first.no }) : tx("misc.days_range", { from: first.no, to: days[days.length - 1].no })}
      photo={photo}
      chapter={range[0] === 0}
    >
      {days.map((d) => (
        <section key={d.no} className="x2-day" data-b={`day${d.no}`}>
          {!single ? (
            <header className="x2-day-head">
              <span className="x2-when">{[tx("misc.day_no", { n: d.no }), d.dateLine].filter(Boolean).join(" · ")}</span>
              <h3 className="x2-h3">{d.title}</h3>
            </header>
          ) : null}
          <ol className="x2-stops">
            {d.stops.map((s, i) => (
              <li key={i}>
                <span className="x2-time">{s.time ?? ""}</span>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
          {d.tip ? <p className="x2-tip">{d.tip}</p> : null}
          {d.places.length ? (
            <p className="x2-day-places">
              {d.places.map((p, i) => (
                <a key={i} href={p.url}>
                  {p.name}
                </a>
              ))}
            </p>
          ) : null}
        </section>
      ))}
    </ContentPage>
  );
}

/* ---------- places with map links ---------- */
export function Places({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const places = model.places.slice(range[0], range[1]);
  return (
    <ContentPage
      model={model}
      kind="places"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.places")}
      eyebrow={model.destination || model.bookLabel}
      title={tx("sections.places")}
      photo={null}
      chapter={range[0] === 0}
    >
      {range[0] === 0 ? <p className="x2-note">{tx("misc.places_note")}</p> : null}
      <ol className="x2-places" data-b="places">
        {places.map((p, i) => (
          <li key={i}>
            <span className="x2-when">{p.day ? tx("misc.day_no", { n: p.day }) : ""}</span>
            <span>
              <a href={p.url} className="x2-place-name">
                {p.name}
              </a>
              {p.note ? <span className="x2-place-note">{p.note}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </ContentPage>
  );
}

/* ---------- phrases ---------- */
export function Phrases({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  return (
    <ContentPage
      model={model}
      kind="phrases"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.phrases")}
      eyebrow={model.destination || model.bookLabel}
      title={tx("sections.phrases")}
      photo={null}
      chapter
    >
      <dl className="x2-phrases" data-b="phrases">
        {model.phrases.map((p, i) => (
          <div key={i}>
            <dt>
              {p.phrase}
              {p.pronunciation ? <span className="x2-say">{p.pronunciation}</span> : null}
            </dt>
            <dd>{p.translation}</dd>
          </div>
        ))}
      </dl>
    </ContentPage>
  );
}

/* ---------- safety ---------- */
export function Safety({ model, pageNo, total, watermark }: Common) {
  const { tx } = model;
  return (
    <ContentPage
      model={model}
      kind="safety"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.safety")}
      eyebrow={model.destination || model.bookLabel}
      title={tx("sections.safety")}
      photo={pickPhoto(model, pageNo)}
      chapter
    >
      <ul className="x2-features" data-b="safety">
        {model.safety.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
      <p className="x2-note">{tx("misc.safety_note")}</p>
    </ContentPage>
  );
}

/* ---------- packing list ---------- */
export function Packing({ model, pageNo, total, watermark, range }: Common & { range: [number, number] }) {
  const { tx } = model;
  const items = model.packing.slice(range[0], range[1]);
  const groups = [...new Set(items.map((x) => x.category.trim() || "-"))];
  return (
    <ContentPage
      model={model}
      kind="packing"
      pageNo={pageNo}
      total={total}
      watermark={watermark}
      label={tx("sections.packing")}
      eyebrow={model.destination || model.bookLabel}
      title={tx("sections.packing")}
      photo={null}
      chapter={range[0] === 0}
    >
      <div className="x2-packing" data-b="packing">
        {groups.map((g) => (
          <section key={g}>
            {g !== "-" ? <h3 className="x2-h3">{optionLabel(tx, "packCategories", g)}</h3> : null}
            <ul className="x2-checklist">
              {items
                .filter((x) => (x.category.trim() || "-") === g)
                .map((x, i) => (
                  <li key={i} data-done={x.packed ? "" : undefined}>
                    <span className="x2-check" aria-hidden="true" />
                    <span>{x.item}</span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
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
