# BUGFIXES / UI polish

Working list for the next UI + billing pass. Paths are relative to the repo root.

## 1. Motion animations (motion.dev)

`motion` is not installed yet: `npm i motion` in `apps/web`, import from `motion/react`.

General rules
- Respect `prefers-reduced-motion` (`useReducedMotion`, or `MotionConfig reducedMotion="user"` once in `app/[locale]/layout.tsx`).
- Trigger on viewport entry with `whileInView` / `useInView({ once: true, amount: 0.4 })`.
- Shared presets in one file (`lib/motion.ts`): `fadeUp`, `stagger`, spring config. No per-component magic numbers.
- Text: split headlines by word and stagger (`delay: i * 0.04`), body copy fades up as one block. Do not animate long paragraphs per character.
- Cards / grids: stagger children by 60-80 ms, translateY 16px -> 0, opacity 0 -> 1.

### 1a. Before/After slider auto-plays on scroll
File: `apps/web/components/marketing/BeforeAfter.tsx`
- When the section is >= 50% in view, animate the divider automatically for ~2.5 s: 50% -> 20% -> 80% -> 50% (`animate(x, [50, 20, 80, 50], { duration: 2.5, ease: "easeInOut" })` on a `useMotionValue`).
- Play once per page view. Cancel immediately on first pointer/touch/keyboard interaction so the user never fights the animation.
- Slider position is driven by the motion value so manual drag and auto-play share one source of truth.

### 1b. Location analysis dots pop in one after another
Files: `apps/web/components/marketing/FeatureSections.tsx` (landing), plus the location result in `apps/web/components/wizard/StepLocation.tsx` if it renders the same dots.
- Dots scale 0 -> 1 with a spring (`stiffness: 400, damping: 18`), staggered 120-150 ms, starting when the block enters the viewport.
- Optional: a short ping ring on each dot after it lands.

### 1c. Everything else (smart text/component motion)
- Landing sections (`app/[locale]/(marketing)/page.tsx`, `Hero`, `ExamplesGallery`, `StyleShowcase`, `ComparisonTable`, `FaqSection`): headline word-stagger, card stagger, subtle hover lift.
- FAQ accordion: animate height with `AnimatePresence`.
- Number/price changes (plan cards): animated count-up.

## 2. One free brochure per user, then paywall

Backend (`apps/api`)
- Quota lives in `app/services/billing.py` (`quota_available`, `consume_quota`, `plan_state`); currently no subscription means no quota.
- Add a lifetime free allowance: count the user's finalized/generated exposes (or add `users.free_exposes_used`, default 0, migration via alembic). `quota_available` returns true when there is no live plan AND `free_exposes_used < FREE_EXPOSES` (`app/config.py`, default 1).
- `consume_quota` consumes the free allowance first when there is no active plan, so a paying user never burns it.
- Decide what counts as "created": generation (costs money) vs. download/export. Recommendation: count at the first successful generation, and never charge again for re-rendering that same expose.
- Abuse: tie to verified email (already required) and consider one free per Google OAuth identity; accept that multi-account abuse is possible and rate-limit by IP if it shows up.
- Expose `free_remaining` in `plan_state` / the account endpoint.

Frontend (`apps/web`)
- `components/account/PlanQuota.tsx`: show "1 free brochure left" / "Free brochure used".
- Wizard: when `free_remaining == 0` and no plan, route the generate/finish step to `PlanCard` selection / checkout instead of failing.
- Landing + pricing copy: "First brochure free".

Tests: free allowance consumed once, paid plan unaffected, second generate without plan returns the quota error (`test.sh` / `apps/api` tests).

## 3. Login page: stacked brochure cards

File: `apps/web/components/account/AuthShell.tsx` (right-hand panel).

Layout reference: an `ImgStack` component (`@/components/ui/image-stack`), used as:

```tsx
import ImgStack from "@/components/ui/image-stack";

const imageUrls: string[] = [/* 5 brochure images */];

<main className="w-full p-6 flex">
  <div className="w-full flex-1">
    <div className="h-full flex items-center justify-center">
      <ImgStack images={imageUrls} />
    </div>
  </div>
</main>
```

Only the usage snippet was provided, not the `image-stack` source, so build the component to match this API: `images: string[]` in, a centered stack of cards out (one card in front, the rest visibly stacked behind with slight offset/scale).

Change versus the reference: **it advances automatically** (the reference is interaction-driven).
- Auto-advance every ~3-4 s (`setInterval` or a motion `animate` loop). The front card fades out and moves left (`x: -120, opacity: 0, rotate: -6`), the next card moves to the front, and the exited card is re-appended at the back of the stack (infinite loop). `AnimatePresence` + `layout` handles the reflow.
- Pause on hover/focus, resume on leave; also pause when the tab is hidden (`document.visibilityState`).
- Respect `prefers-reduced-motion`: static stack, no auto-advance.
- Images: real rendered brochure covers/pages, 5-6 optimized WebP files in `public/` (same assets as `ExamplesGallery`), not remote CDN URLs. Use `next/image` with explicit sizes and `priority` on the first card only.
- The stack sits inside the right-hand auth panel; hidden on small screens (panel is already desktop-only; verify).

## 4. Fonts

Current (`apps/web/lib/fonts.ts`, `styles/tokens.css`, `brand/`): Plus Jakarta Sans (display) + Geist (text).
- Switch platform UI to **Poppins** (display: 500/600/700, text: 400/500). Poppins has no variable font, so list explicit weights in `next/font/google` to keep the payload small.
- Update `--font-display` / `--font-text` in `styles/tokens.css`, then `npm run tokens:sync` so `brand/tokens.css` stays the source of truth. Update `DESIGN.md`.
- Keep the curated exposé fonts (`lib/expose/font-pairs.ts`) as is: those are the brochure fonts, not the platform UI. Consider adding Poppins as one of the brochure pairs.
- Check Spanish/German diacritics and the Tailwind `font-sans` mapping after the swap; re-check truncation/line-height since Poppins runs wider than Geist.

## 5. Making generated brochures consistently premium (decision)

> **Status: implemented as generated designs.** The design language lives in `apps/api/prompts/brochure.md` and is
> read by the app (`services/design.py`). Each exposé gets its own parametric `DesignSpec` (AI-composed when a model
> is configured, otherwise a seeded procedural generator), rendered by `components/expose` from CSS variables. The
> four legacy presets remain only for exposés created before this change. The notes below are the original decision record.

Question: one `design-brochure.md`, or upload 50+ premium reference brochures?

Recommendation: do both, but in different roles. Do not feed 50 brochures to the model on every generation.

1. **`design-brochure.md` (design system, always in the prompt).** Short and opinionated, a few hundred tokens: grid and margins, whitespace rules, type scale per font pair, max words per page, image treatment, color-usage rules (one accent, no pure black), what is forbidden (clip-art, more than 2 fonts, centered body text). Lives next to `apps/api/app/services/prompts.py` and is loaded from there. This is cheap, deterministic and versioned in git. It sets the floor.
2. **Reference library (curated, used offline first).** Collect the 50+ brochures, then:
   - Run each once through a vision model to extract a structured style spec (layout archetype, palette, font pair, density, cover type) and store it as JSON.
   - Cluster into 5-8 named style presets (this maps onto the existing `StyleShowcase` / house styles). The user picks a preset in the wizard; the preset's spec plus 2-3 of its best reference pages go into the generation prompt as few-shot examples.
   - Use the references as a regression set: after every prompt change, regenerate a fixed set of test properties and eyeball against them.
3. **Constrain the output, don't just describe it.** The biggest quality lever is not the prompt but templates: the model fills slots in hand-built, premium layouts (`components/expose/pages/*`) with validated tokens (fonts from `font-pairs.ts`, palette from the preset). Free-form model-generated layout is where bad designs come from.

Open points for you:
- Licensing: only use brochures you own or are licensed to use as in-product examples; for style extraction (specs, not copies) the bar is lower, but do not ship their images.
- Who curates? Quality of the 50 matters more than the count; 15 great ones beat 50 mixed ones.

## Suggested order
1. Fonts (small, unblocks visual review)
2. Free brochure + paywall (revenue logic, has tests)
3. Motion library + slider/dots
4. Login stacked cards
5. Design system doc + preset extraction
