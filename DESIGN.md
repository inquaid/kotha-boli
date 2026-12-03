---
name: Kotha Boli
description: Accessible Bangla post-stroke home speech rehabilitation design system built on clinical paper, deep clinical teal, and high-legibility typography.
colors:
  clinical-paper: "#F8FBFA"
  elevated-surface: "#FFFFFF"
  slate-ink: "#111827"
  muted-slate: "#475569"
  clinical-teal: "#0B5D57"
  teal-tint: "#EAF4F2"
  sage-positive: "#166534"
  sage-surface: "#ECFDF5"
  warm-ochre: "#92400E"
  ochre-surface: "#FEF3C7"
  crimson-alert: "#991B1B"
  hairline-border: "#D9E2E0"
typography:
  display:
    fontFamily: "Figtree, Noto Sans Bengali, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Figtree, Noto Sans Bengali, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Atkinson Hyperlegible, Noto Sans Bengali, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  bengali-prompt:
    fontFamily: "Noto Sans Bengali, Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0em"
  label:
    fontFamily: "Atkinson Hyperlegible, Noto Sans Bengali, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
  frame: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
components:
  button-primary:
    backgroundColor: "{colors.clinical-teal}"
    textColor: "{colors.elevated-surface}"
    rounded: "{rounded.lg}"
    padding: "12px 24px"
  button-outline:
    backgroundColor: "{colors.elevated-surface}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.lg}"
    padding: "12px 24px"
  card-surface:
    backgroundColor: "{colors.elevated-surface}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.xl}"
    padding: "20px"
---

# Design System: Kotha Boli

## Overview

**Creative North Star: "Bangladeshi Clinical Print & Acoustic Calm"**

Kotha Boli pairs high-clarity medical print discipline with tactile mobile interactions built for post-stroke visual neglect and motor fatigue. Marketing and overview surfaces lead with open typographic rhythm and interactive clinical artifacts rather than boxed card walls. Patient and clinician views stay calm, legible, and unambiguous so a family caregiver can run a 15-minute spoken Bangla drill with one hand while a therapist triages 42 discharged homes by exception.

**Key Characteristics:**
- High-contrast Deep Clinical Teal (`#0B5D57`) primary targets exceeding WCAG 2.2 AAA (`>= 7:1`) for post-stroke accessibility
- Dual-script pairing of Atkinson Hyperlegible (`I/l/1` and `0/O` clarity), Figtree display headings, and Noto Sans Bengali
- Non-punitive patient feedback using warm ochre hints and sage encouragement, reserving crimson strictly for therapist swallowing safety stops
- Elevation declared once via crisp `1px` borders or tonal fills without double ghost shadows

## Colors

The palette anchors on light clinical paper (`oklch(0.985 0.004 175)`) and slate ink (`oklch(0.205 0.025 245)`), reserving saturated color strictly for primary actions, acoustic state cues, and therapist safety escalations.

### Primary
- **Clinical Teal** (`oklch(0.415 0.075 182)` / `#0B5D57`): Primary patient drill targets, active navigation indicators, Hero preview CTA, and core data series.

### Secondary
- **Soft Sage Tint** (`oklch(0.955 0.014 182)`): Gentle icon wells, hint button fills, Track 1 pipeline band, and subtle selected preset pills.
- **Deep Sage Positive** (`oklch(0.445 0.115 148)` on `oklch(0.958 0.038 148)`): Patient encouragement banners and improving onset sparklines.
- **Warm Ochre Cue** (`oklch(0.48 0.13 62)` on `oklch(0.964 0.044 88)`): Progressive 3-step spoken/semantic hints and ambient room-noise guidance.
- **Muted Crimson Alert** (`oklch(0.44 0.165 25)`): Reserved exclusively for therapist swallowing safety stops and urgent attention KPI surfaces; never displayed on patient screens as an error X.

### Neutral
- **Clinical Paper** (`oklch(0.985 0.004 175)`): Primary page canvas.
- **Pure Elevated Surface** (`oklch(1 0 0)`): Hero drill frame, mobile patient viewport, and clinician cards.
- **Deep Slate Ink** (`oklch(0.205 0.025 245)`): Primary headings and body copy (`> 14:1` contrast).
- **Muted Slate** (`oklch(0.435 0.022 245)`): Secondary metadata and descriptive captions.
- **Hairline Border** (`oklch(0.892 0.009 190)`): Structural dividers and card strokes.

**The Zero-Red Patient Rule.** Never render red failure X icons or punitive alerts on the patient practice surface. Reserve crimson exclusively for therapist swallowing safety flags.

## Typography

**Display Font:** Figtree (with Noto Sans Bengali and system sans-serif fallback)
**Body Font:** Atkinson Hyperlegible (with Noto Sans Bengali and system sans-serif fallback)
**Bangla Prompt Font:** Noto Sans Bengali

**Character:** Atkinson Hyperlegible maximizes glyph disambiguation (`I` vs `l` vs `1`, `0` vs `O`) for stroke survivors and caregivers reading under home lighting, while Figtree gives headings confident geometric weight and Noto Sans Bengali ensures balanced Bangla vowel signs at large drill sizes.

### Hierarchy
- **Display** (`700`, `clamp(1.875rem, 3.5vw, 3rem)`, `1.12`): Hero title on `/`, balanced wrapping (`-0.025em` tracking).
- **Headline** (`700`, `1.5rem` to `1.875rem`, `1.2`): Section headings across overview and `/therapist` header.
- **Bangla Prompt** (`700`, `1.875rem` to `2.25rem`, `1.35`): Large patient drill words (`ভাত`, `পানি`) inside the Center-60% safe zone.
- **Body** (`400`, `1rem`, `1.6`): Prose and instructions constrained within `62ch` (`text-wrap: pretty`).
- **Label** (`600`, `0.75rem`, `1.3`): Compact badge text, axis units, and table headers (`tabular-nums` on all figures).

**The Tabular Numerals Rule.** Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to every clinical latency, CPP, VOT, countdown, and 6-digit cohort code so figures align vertically and never jitter during live countdowns.

## Layout

Overview `/` uses an open `max-w-6xl` (`1152px`) container alternating between light clinical paper and elevated white bands separated by `1px` full-width hairlines. Desktop hero pairs copy and interactive Bangla drill proof in a 12-column split, followed by an open definition list alongside a geometric reach SVG, a 4-column connected sequence, a responsive Two-Track SVG diagram (horizontal desktop, vertical mobile), and a 4-column borderless safety grid. `/practice` pairs a `400px` centered mobile frame with an adjacent Judge Companion (`minmax(0,400px) 1fr`), keeping all patient buttons within the middle 60% corridor.

## Elevation & Depth

Surfaces rely on tonal layering and crisp `1px` borders rather than heavy drop shadows. Only browser focus rings (`3px solid` ring with `2px` offset) and sheet overlays carry stronger foreground separation.

**The Single-Boundary Rule.** Declare card boundaries once with a `1px` hairline border or a tonal surface fill. Never combine a `1px` border with a soft drop shadow on the same card.

## Shapes

- **Primary buttons & inputs:** `12px` radius (`--radius`), minimum `44px` to `56px` tactile hit target on patient steps.
- **Cards & containers:** `16px` radius (`rounded-2xl`) on overview and dashboard panels; `24px` (`rounded-3xl`) on the mobile patient viewport frame.
- **Badges & status pills:** Pill shape (`rounded-full` / `rounded-4xl`) reserved strictly for compact status labels and step dots.

## Components

### Buttons
- **Shape:** `12px` radius (`12px`), tactile press scale (`0.975`) over `150ms` snappy cubic-bezier (`cubic-bezier(0.23, 1, 0.32, 1)`).
- **Primary:** Deep Clinical Teal (`#0B5D57`) fill with near-white text (`oklch(0.99 0.003 180)`), `48px` to `56px` height on mobile steps.
- **Outline / Secondary:** White card or Soft Sage Tint fill with `1px` border and dark ink label.

### Interactive Hero Drill Specimen (`HeroPreviewCard.astro`)
- **Structure:** Elevated `16px`-radius clinical frame showing `Cohort 482910`, `8s onset window`, interactive `Center-60% Zone` outline toggle, SVG pictogram (`ভাত`), `/audio/bn/word-bhat.mp3` playback with animated 5-bar waveform, and cycling `Hint 1/3` disclosure.

### Exception & Trend Cards (`KpiStrip`, `ExceptionQueue`, `PatientDetailSheet`)
- **KPI Accent:** Urgent attention (`> 0`) uses subtle crimson tint (`bg-destructive/5 ring-destructive/25`) and leading `AlertTriangle` icon; pending approvals use soft teal tint (`bg-secondary/50 ring-primary/25`) and `Clock` icon.
- **Dual-Axis Acoustic Charts:** Recharts `LineChart` instances separate metrics with distinct physical units onto dedicated left and right `YAxis` scales with unit tick formatters (`s` vs `dB`, `ms` vs `%`) and persistent top legends.

### Navigation
- Sticky `backdrop-blur-xs` top bar with brand emblem (`public/favicon.svg`), `Kotha Boli` + `কথা বলি` mark, and 3 primary routes (`Overview`, `Patient App`, `Therapist`) using `44px` desktop / `40px` mobile hit targets.

## Do's and Don'ts

### Do:
- **Do** keep primary patient controls inside the centered 60% width zone with `>= 7:1` text contrast and `48px+` touch targets.
- **Do** validate `bn.json` and `en.json` 1:1 key parity via `npm run i18n:check` after any copy change.
- **Do** keep prose free of em-dashes, passive constructions, and bold-colon label lists.

### Don't:
- **Don't** place one-sided accent bars down the edge of rounded cards; use full tonal fills, borders, or leading icons instead.
- **Don't** plot metrics with incompatible units (such as seconds and decibels) on a single shared Y-axis.
- **Don't** put judge simulation buttons inside the patient mobile viewport frame.
