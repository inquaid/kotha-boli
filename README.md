<p align="center">
  <img src="./public/favicon.svg" alt="Kotha Boli logo" width="56" height="56" />
</p>

<h1 align="center">Kotha Boli</h1>

<p align="center">
  <strong>Bangla Post-Stroke Home Speech Rehabilitation</strong><br />
  Aethermind 2026 &middot; Track 02: Medical &amp; Healthcare &middot; UN SDG Target 3.8
</p>

> [!IMPORTANT]
> **Aethermind 2026 Round 1 Frontend Prototype (Pre-Dec 11 Submission)**  
> This repository intentionally contains **only static frontend code, mock clinical data, static Bangla audio/SVG assets, and documentation**. Per the Aethermind 2026 Official Rulebook, zero backend servers, database schemas, API endpoints, or live ML inference code are included prior to Round 3 (Dec 11, 2026). Cross-route interactions between the therapist dashboard and caregiver app sync locally in browser storage.

---

## Why Kotha Boli

Bangladesh has roughly **0.9 speech-language therapists per million people**, mostly concentrated in Dhaka, while **40.39% of post-stroke patients develop aphasia** (77.88% non-fluent) and rural clinic travel averages **\$328/month**. Kotha Boli enables one hospital therapist to supervise **30–50 discharged patients** at home through structured 15-minute caregiver-assisted Bangla speech sessions and an exception-first triage dashboard.

### Clinical & Accessibility Guardrails

| Guardrail | Implementation in Frontend |
| :--- | :--- |
| **Visual Neglect & Motor Limits** | Primary patient targets stay inside a **Center-60% safe zone** at **>= 7:1 contrast** with tactile controls, built around 60%–65% post-stroke visual neglect and 47.4% right-side weakness. |
| **Non-Fluent Bangla Typographic Hierarchy** | Uses `Noto Sans Bengali` (`24px–32px`) with illustrated Bangladeshi pictograms (`ভাত`, `পানি`, `ওষুধ`, `রিকশা`, `ক/খ`, `প/ফ`, `/আ/`), clean audio cues, and zero dense forms. |
| **Zero Swallowing Drills** | Swallowing drills are excluded across every screen due to **46.6%–58.8%** post-stroke aspiration risk. Mandatory caregiver swallowing screening pauses practice if symptoms appear. |
| **Zero Punitive Feedback** | Replaces red `X` error states with progressive 3-step cues, an **8–10 second** speech-onset wait window, and regional Bangla dialect tolerance (Standard, Sylhet, Chatgaya). |
| **Non-Diagnostic Clinical Scope** | Tracks progress relative to each patient's **Day-1 Baseline** and proposes practice tiers for **10-second therapist approval**. |

---

## Live Routes & Interactive Demo

| Route | Audience | Capabilities |
| :--- | :--- | :--- |
| `/` | Judges & Visitors | Zero-JS static Astro overview explaining clinical barriers, the 4-step care loop, safety boundaries, and the planned Dec 11 two-track pipeline. |
| `/practice` | Caregiver & Patient | Bilingual mobile workspace (`বাংলা` / `EN`) with 6-digit cohort join, audio-assisted positioning & swallowing safety screen, room-noise check, Day-1 baseline, active drill cards with progressive hints, and weekly progress summary. Also includes a Judge Demo Bar for instant step switching and Center-60% safe-zone inspection. |
| `/therapist` | Speech-Language Therapist | Exception-first clinical dashboard (`42` patient roster KPI strip), swallowing safety stop & Day-1 approval triage queue, patient trend drawer with **Recharts** Week 1–4 acoustic charts (onset latency, CPP steadiness, stop contrast VOT, pause ratio), and **Class Studio** for generating live 6-digit cohort codes. |

### Cross-Route Walkthrough for Reviewers

1. **Create a Cohort on `/therapist`**: Open **Class Studio**, enter a cohort name, adjust dialect tolerance / wait window / target pack, and select **Create Cohort** to generate a 6-digit code.
2. **Join & Trigger Safety Escalation on `/practice`**: Enter that 6-digit code in **Patient & Caregiver App**, start setup, and select **Yes** on Q1/Q2/Q3 during the **Swallowing Safety Screen** — the session pauses safely and immediately surfaces on the `/therapist` **Exceptions & Approvals** queue.
3. **Complete Drills & Inspect Acoustic Trends**: Reset or step to **Practice**, advance through progressive hints and audio cues (`public/audio/bn/*.mp3`), then open any patient's **Trends** drawer on `/therapist` to inspect their Track 1 & Track 2 curves and Praava/DocTime outpatient QR summary.

---

## System Workflows

### 1. Guided Home Care Loop (Implemented in Round 1 UI)

```mermaid
flowchart LR
    CS["1. Class Studio (/therapist)"] -->|"6-Digit Cohort Code"| CO["2. Caregiver Setup (/practice)"]
    CO -->|"Mandatory Swallowing Screen"| SAFE{"Aspiration Risk?"}
    SAFE -->|"Yes"| STOP["Pause Drills + Flag Therapist Queue"]
    SAFE -->|"Clear"| BASE["3. Noise Check + Day-1 Baseline"]
    BASE -->|"10-Second Review"| APP["4. Therapist Approves Tier"]
    APP -->|"Active Plan"| DAILY["5. 15-Min Daily Spoken Practice"]
    DAILY -->|"Weekly Metrics & Opt-In Clips"| TRIAGE["6. Exception-First Dashboard"]
```

### 2. Planned Two-Track Speech Pipeline (Dec 11 Backend Architecture)

```mermaid
flowchart TD
    MIC["Phone AudioWorklet WAV / 64 kbps Opus (WebRTC DSP Disabled)"] --> T1["Track 1: Denoised Speech (48 kHz DeepFilterNet -> 16 kHz)"]
    MIC --> T2["Track 2: Raw Audio Path (80 Hz High-Pass Filter)"]
    T1 --> VAD["silero-vad Pause Ratio & Onset Latency"]
    VAD --> CTC["Wav2Vec2 Soft-Window CTC + Constrained BanglaASR (Dialect Tolerant)"]
    T2 --> CPP["Sustained /aa/ Vowel Cepstral Peak Prominence (CPP)"]
    T2 --> VOT["Stop Consonant Burst Energy & torchcrepe VOT (k/kh, p/ph)"]
    CTC --> OUT["< 5 KB Structured Feedback JSON + Therapist Trends"]
    CPP --> OUT
    VOT --> OUT
```

---

## Project Structure

```text
.
├── .dockerignore                    # Keeps build context minimal (excludes node_modules, dist, docs)
├── .node-version                    # Pins Node 24 (>= 22.23.4 required by Astro 7)
├── Dockerfile                       # Multi-stage Node 24 build -> Nginx 1.27 static container
├── astro.config.mjs                 # Astro static config, React islands, Tailwind v4, sitemap
├── deploy/nginx.conf                # Clean Astro route resolution & static asset cache headers
├── playwright.config.ts             # Desktop Chrome + Pixel 7 mobile E2E test configuration
├── public/
│   ├── audio/bn/*.mp3               # Static Bangla voice cues for setup, vowels, stops & words
│   ├── favicon.svg                  # Vector brand emblem
│   ├── manifest.webmanifest         # Standalone mobile PWA manifest
│   ├── robots.txt                   # Crawl & sitemap directive
│   └── sw.js                        # Static shell & Bangla audio offline cache service worker
├── scripts/
│   └── check_i18n_parity.py         # Enforces 1:1 key parity across bn.json and en.json (88 keys)
├── src/
│   ├── components/
│   │   ├── practice/                # Caregiver & patient React island components
│   │   ├── static/                  # Zero-JS overview components
│   │   ├── therapist/               # KPI strip, exception queue, trends sheet, Class Studio
│   │   └── ui/                      # Accessible shadcn/ui + Radix primitives
│   ├── data/                        # Bangladeshi drill packs and mock post-stroke patient cohort
│   ├── i18n/                        # Bilingual Bangla (bn.json) & English (en.json) dictionaries
│   ├── layouts/BaseLayout.astro     # Shared accessible chrome, JSON-LD metadata & PWA shell
│   ├── lib/demo-store.ts            # Local cross-route demo state sync
│   ├── pages/                       # index.astro (/), practice.astro (/practice), therapist.astro (/therapist)
│   └── styles/global.css            # OKLCH color tokens, Center-60% helpers, Bangla font setup
└── tests/round1.spec.ts             # Automated Playwright desktop & mobile verification suite
```

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Start Astro development server
npm run dev

# Verify 1:1 Bangla/English translation key parity (88 keys)
npm run i18n:check

# Run Astro + TypeScript strict type checking
npm run check

# Build static production output to dist/
npm run build

# Run Playwright desktop & mobile E2E tests
npx playwright install chromium
npx playwright test
```

Production builds output pure static HTML/CSS/JS bundles to `dist/`, configured for `https://kothaboli.navojatralabs.com`. For **Hostinger KVM 1 + Coolify**, deploy with **Build pack: `Dockerfile`** (which builds `dist/` using `node:24-alpine` and serves static assets via `nginx:1.27-alpine` on port `80` behind Coolify's automatic Traefik HTTPS proxy).

---

## AI, Speech & Open-Source Disclosures (Rulebook Section 7.2)

| Category | Tool / Package | Role in Round 1 Frontend |
| :--- | :--- | :--- |
| **AI Coding Assistance** | Google Antigravity (Gemini) | UI scaffolding, TypeScript/React refactoring, accessibility fixes, and Playwright test authoring. |
| **Synthetic Bangla Audio** | `edge-tts` (`bn-BD-NabanitaNeural`) | Pre-rendered static `.mp3` Bangla caregiver/patient drill prompts in `public/audio/bn/`. No live TTS calls run in production. |
| **Frontend & UI Stack** | `Astro`, `React 19`, `Tailwind CSS v4`, `shadcn/ui`, `Radix UI`, `Recharts`, `Lucide React` | Static routing, interactive practice/therapist islands, charts, and accessible UI primitives under permissive open-source licenses. |
| **Fonts & QA** | `Noto Sans Bengali`, `Plus Jakarta Sans`, `Playwright` | Bilingual typography and cross-viewport automated UI verification. |

> [!NOTE]
> All clinical scenario metrics (`Md. Karim Uddin`, cohort `482910`, Day-1 baselines, and acoustic trend histories) are deterministic synthetic mock records created strictly for this Round 1 frontend demonstration.
