# Kotha Boli (কথা বলি)

> **Non-diagnostic Bangla adaptive speech practice prototype.** Helps patients speak freely, see every mispronounced word mapped to its target, practice 1 word at a time with live AI recalibration, and lets therapists tune the AI from real clinical edits.

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](#license)

## System Loop (2 Roles, 4 AI Tasks)

```mermaid
flowchart LR
  P["Patient Speaks (Free or Prompted)"] --> T2["AI Scans Utterance (Spoken -> Expected)"]
  T2 --> T3["Mispronounced Words Array"]
  T3 --> T4["Dedicated 1-Word Session (5-10 Steps)"]
  T4 -->|"Struggling"| R["Live AI Recalibration"]
  R --> T4
  T4 -->|"Progress"| P
  T2 --> TH["Therapist Admin Review"]
  TH -->|"Save Adjustments"| L["AI Learns Rule"]
  L --> T2
```

## Features

- **Landing Overview (`/`)**: Minimal entry to **1. Patient** (`/practice`) and **2. Therapist** (`/therapist`), with a live interactive preview of mispronounced-word mapping and syllable ladders.
- **Patient Dashboard (`/practice`)**:
  - **Speak & Detect**: `Free Speech` by default plus an optional `Sentence Prompt` toggle, Web Speech API mic capture (`bn-BD`), quick multi-word Bangla presets, whole-utterance token diff, and detected easy sounds.
  - **1-Word Session**: Comfort-matched 5 to 10 step syllable ladder (`ভ, ভু, ভো...`) with Bangla audio cues, live recalibration when struggling, and infinite word-by-word practice.
  - **Progress**: Speech scan history, mastery counters, and a word-by-word Recharts bar chart.
- **Therapist Admin (`/therapist`)**: Reviews patient mispronounced words and generated practices, adjusts expected targets, syllable steps, and rep counts inline, and stores learned rules (`TherapistAdjustmentRule`) that shape future AI scans.

## Local Development

```bash
npm install
npm run dev        # http://localhost:4321
npm run i18n:check # Verify 1:1 Bangla/English i18n key parity
npm run check      # Astro + TypeScript checks
npm run build      # Static bundle in dist/
```

## Contest Disclosure (Aethermind 2026)

This Round 1 build is a static Astro + React frontend (`output: 'static'`) with deterministic client-side simulation and `localStorage` persistence (`kotha-boli-app-state-v4`). Speech audio cues use static `.mp3` assets plus browser `SpeechSynthesis` fallback. Local ASR and FastAPI backend integration (`RTX 3050 4 GB VRAM`) is reserved for post-freeze backend implementation.

## License

MIT
