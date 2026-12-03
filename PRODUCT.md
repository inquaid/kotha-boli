# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Discharged stroke survivors & family caregivers (`/practice`)**: Non-fluent aphasia and post-stroke motor/visual neglect patients at home in Bangladesh, assisted by a family caregiver on a budget Android smartphone in Bangla (`বাংলা`) or English.
2. **Hospital speech-language therapists (`/therapist`)**: Clinicians at centers like CRP and NINS&H managing 30 to 50 discharged patients across regional cohorts via exception-first triage.
3. **Clinical reviewers & competition judges (`/`)**: Evaluating clinical safety, Bangla dialect tolerance, acoustic architecture, and operational feasibility under UN SDG Target 3.8.

## Product Purpose

Kotha Boli enables one speech-language therapist to supervise 30 to 50 discharged stroke survivors at home through structured 15-minute caregiver-assisted Bangla speech sessions and an exception-first clinic triage dashboard.

## Positioning

Unlike English-only AAC tap-board apps or unconstrained LLM graders, Kotha Boli requires spoken Bangla output with an 8 to 10 second onset window, regional dialect tolerance (Standard, Sylheti, Chatgaiya), zero swallowing drills on any screen, and deterministic two-track acoustic feedback relative to each patient's Day-1 baseline.

## Operating Context

- Caregivers join using a 6-digit clinic cohort code, complete positioning guidance and a mandatory 3-question swallowing safety check, run a 1.5-second room-noise check, and guide 15-minute daily spoken sessions.
- Therapists configure cohorts in Class Studio, spend 10 seconds approving Day-1 baseline tiers, review exception flags (swallowing safety stops, 3x silent streaks, stalled Week-1 progress), and inspect Week 1 to 4 acoustic trends.
- Cross-route state syncs locally in browser storage (`kotha-boli-demo-state-v1`) for this Round 1 static frontend prototype.

## Capabilities and Constraints

- Static Astro build (`output: 'static'`) with React 19 interactive islands on `/practice` and `/therapist`, Tailwind CSS v4, Radix UI, and Recharts v3.
- Round 1 frontend prototype contains zero backend servers, database schemas, API routes, or live ML inference; all clinical patient records are deterministic synthetic mock data.
- Pre-rendered Bangla audio cues live in `public/audio/bn/*.mp3` and work offline via `public/sw.js`.
- 1:1 translation key parity between `src/i18n/bn.json` and `src/i18n/en.json` enforced by `scripts/check_i18n_parity.py`.

## Brand Commitments

- Name: Kotha Boli (`কথা বলি`), vector audio-bar brand mark (`public/favicon.svg`).
- Clinical palette anchor: Deep Clinical Teal (`#0B5D57`) on clean light clinical paper (`>= 7:1` contrast on primary patient targets).
- Non-punitive patient UI: never display red X error states on the patient screen; reserve crimson alerts strictly for therapist swallowing safety stops.

## Evidence on Hand

- Cited Bangladesh clinical figures from NINS&H, CRP, and Lahiri et al. (2020): ~0.9 SLTs per million people (100 to 120 therapists for 160M+ population), 22% CRP rehab referral rate, 40.39% post-stroke aphasia (77.88% non-fluent; Broca's 38.5%, Global 27.9%), $328/month urban clinic travel cost, 60% to 65% visual neglect, 47.4% right-side weakness, and 46.6% to 58.8% post-stroke aspiration risk.
- Interactive demo data in `src/data/drill-packs.ts` and `src/data/mock-patients.ts` (`Md. Karim Uddin`, cohort `482910`, `Halima Begum`, `Rafiqul Islam`, `Nurjahan Akter`, `Abdus Sattar`).

## Product Principles

1. **Patient center-60% calm**: Primary patient controls stay centered with >= 7:1 contrast, large Bangla type (`24px` to `32px`), and zero punitive failure markers.
2. **Swallowing safety first**: Any aspiration symptom immediately pauses practice and escalates to the therapist queue.
3. **Exception-first clinician clarity**: Therapists see urgent stops, silent streaks, and 10-second approvals before routine records.
4. **Dialect-tolerant spoken assessment**: Honor regional Bangla vocabulary and consonant shifts relative to Day-1 baseline.

## Accessibility & Inclusion

- WCAG 2.2 AAA target (`>= 7:1` contrast) for primary patient controls, minimum `44px` to `56px` tactile hit areas, visible focus outlines, `prefers-reduced-motion` support, and bilingual `bn` / `en` parity.
