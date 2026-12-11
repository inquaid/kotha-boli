# Product Scope: Kotha Boli

Kotha Boli is a bilingual (Bangla + English) adaptive speech therapy application with strictly two roles and four core AI tasks.

## Roles

1. **Patient (`/practice`)**: Opens the dashboard, speaks first, reviews detected mispronounced words, practices dedicated one-word sessions infinitely, and tracks progress.
2. **Therapist (`/therapist`)**: Acts as clinical admin, reviews patient mispronounced words and AI-generated practice plans, adjusts them inline when needed, and saves corrections so the AI learns for future sessions.

## Main AI Tasks

1. **Task 1 (Speech Input)**: Accepts patient speech in Bangla (`Free Speech` by default, plus optional `Sentence Prompt` toggle) and aligns spoken words against expected Bangla words across any vocabulary.
2. **Task 2 (Whole-Utterance Scan)**: Scans the full spoken sentence (for example, 5 mispronounced words out of 15 spoken words), outputs a mapped array of mispronounced words (`spoken -> expected`), and infers easy sounds from fluent words.
3. **Task 3 (1-Word Dedicated Sessions)**: Displays the mispronounced word array first and lets the patient launch a dedicated adaptive session focused on 1 word at a time.
4. **Task 4 (Comfort-Matched Adaptive Therapy)**: Builds a dynamic 5 to 10 step syllable sequence anchored in easy sounds (for example, `ভ, ভু, ভো, ভা, ভাত` when `ভাত` is spoken as `ধাত`) and recalibrates upcoming steps live after each attempt until mastery.

## Runtime Phase Disclosure

- **Current Round 1 Build**: Static Astro + React frontend (`output: 'static'`) with deterministic whole-utterance comparison, live session recalibration, and `localStorage` therapist rule learning.
- **Planned Round 2 Build (Post-12:00 PM Dec 11 BST)**: Local FastAPI + SQLite + BanglaASR / Phoneme-CTC + edge-tts backend on NVIDIA RTX 3050 (4 GB VRAM).
