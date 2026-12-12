"""Resumable offline Bangla neural TTS generator for all 32 curated sentences and 139 words.

Generates genuine Bangladeshi neural speech (bn-BD-NabanitaNeural) for every sentence,
word, phoneme lead sound, anchor drill, carrier phrase, and contrast, and uses local
ffmpeg pitch-preserved tempo scaling (atempo=0.82) for instant -25% slow word clips.

Usage (from repo root):
    uv run --with edge-tts python backend/scripts/pregen_lexicon_audio.py
    uv run --with edge-tts python backend/scripts/pregen_lexicon_audio.py --dry-run
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import time
import unicodedata

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.lexicon import (  # noqa: E402
    PREDEFINED_SENTENCES,
    build_word_therapy_plan,
    unique_lexicon_words,
)

VOICE_PRIMARY = "bn-BD-NabanitaNeural"
VOICE_FALLBACK = "bn-BD-PradeepNeural"
AUDIO_OUT_DIR = REPO_ROOT / "public" / "audio" / "bn" / "lexicon"
MANIFEST_OUT = REPO_ROOT / "src" / "data" / "static-tts-manifest.ts"

PRESET_SPOKEN_WORDS = [
    "হাত",
    "ধাত",
    "বাত",
    "নাল",
    "দাল",
    "কাতা",
    "কাবার",
    "পল",
    "হানি",
    "ওসুদ",
    "বারি",
    "লিশা",
]


def normalize_tts_text(text: str) -> str:
    clean = unicodedata.normalize("NFC", text).replace("→", ", ")
    return " ".join(clean.strip().split())


def clip_hash(rate: str, text: str) -> str:
    key = f"{rate}|{text}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:16]


def collect_required_clips() -> tuple[list[tuple[str, str]], list[str]]:
    """Return (network_neural_clips, slow_words_to_derive_locally)."""
    neural_clips: set[tuple[str, str]] = set()
    slow_word_texts: set[str] = set()

    # 1. All 32 predefined sentences (normal -10%)
    for item in PREDEFINED_SENTENCES:
        neural_clips.add(("-10%", normalize_tts_text(item["text"])))

    # 2. All 139 unique words + all 5 clinical therapy step utterances
    for word in unique_lexicon_words():
        norm_word = normalize_tts_text(word)
        neural_clips.add(("-10%", norm_word))
        slow_word_texts.add(norm_word)

        plan = build_word_therapy_plan(word, "", "omitted")
        for step in plan.steps:
            step_text = normalize_tts_text(step.syllable)
            if step.stage_type == "minimal_pair":
                if step.contrast_text:
                    neural_clips.add(("-10%", normalize_tts_text(step.contrast_text)))
                neural_clips.add(("-10%", step_text))
            elif step.stage_type == "mouth_placement":
                neural_clips.add(("-25%", step_text))
            elif step.stage_type == "anchor_position":
                neural_clips.add(("-10%", step_text))
            elif step.stage_type == "target_word":
                neural_clips.add(("-10%", step_text))
            elif step.stage_type == "carrier_phrase":
                neural_clips.add(("-10%", step_text))

    # 3. Common demo preset spoken contrast words
    for spoken in PRESET_SPOKEN_WORDS:
        neural_clips.add(("-10%", normalize_tts_text(spoken)))

    return sorted(neural_clips), sorted(slow_word_texts)


def is_valid_mp3(path: Path) -> bool:
    if not path.exists():
        return False
    size = path.stat().st_size
    if size < 512:
        return False
    head = path.read_bytes()[:4]
    return head.startswith(b"ID3") or (len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0)


async def generate_clip(
    sem: asyncio.Semaphore,
    rate: str,
    text: str,
    out_path: Path,
    max_attempts: int = 6,
) -> tuple[bool, str]:
    import edge_tts

    if is_valid_mp3(out_path):
        return True, "cached"

    async with sem:
        last_err = ""
        for attempt in range(1, max_attempts + 1):
            voice = VOICE_FALLBACK if attempt == max_attempts else VOICE_PRIMARY
            tmp = out_path.with_suffix(f".tmp.{attempt}")
            try:
                comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                await asyncio.wait_for(comm.save(str(tmp)), timeout=8.5)
                if is_valid_mp3(tmp):
                    tmp.replace(out_path)
                    return True, f"gen(a{attempt})"
                tmp.unlink(missing_ok=True)
                last_err = "invalid_mp3"
            except Exception as exc:
                tmp.unlink(missing_ok=True)
                last_err = f"{type(exc).__name__}: {exc}"
            await asyncio.sleep(min(4.0, 0.45 * attempt))
        return False, last_err


def derive_slow_mp3(normal_path: Path, slow_path: Path) -> bool:
    """Create a clean pitch-preserved -25% slow MP3 locally via ffmpeg atempo."""
    if is_valid_mp3(slow_path):
        return True
    if not is_valid_mp3(normal_path):
        return False
    tmp = slow_path.with_suffix(".tmp.slow.mp3")
    res = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(normal_path),
            "-filter:a",
            "atempo=0.82",
            "-b:a",
            "48k",
            str(tmp),
        ],
        capture_output=True,
        check=False,
    )
    if res.returncode == 0 and is_valid_mp3(tmp):
        tmp.replace(slow_path)
        return True
    tmp.unlink(missing_ok=True)
    return False


def write_manifest(all_clips: list[tuple[str, str]]) -> int:
    entries: dict[str, str] = {}
    missing = 0
    for rate, text in all_clips:
        fid = clip_hash(rate, text)
        path = AUDIO_OUT_DIR / f"{fid}.mp3"
        if is_valid_mp3(path):
            entries[f"{rate}|{text}"] = f"/audio/bn/lexicon/{fid}.mp3"
        else:
            missing += 1

    lines = [
        "// Auto-generated by backend/scripts/pregen_lexicon_audio.py — do not hand-edit.",
        "export const STATIC_TTS_FILES: Record<string, string> = "
        + json.dumps(entries, ensure_ascii=False, indent=2)
        + ";",
        "",
        "function normalizeTtsKeyText(text: string): string {",
        "  return text.normalize('NFC').replaceAll('→', ', ').trim().replace(/\\s+/g, ' ');",
        "}",
        "",
        "export function lookupStaticTtsAudio(",
        "  text: string,",
        "  rate = '-10%',",
        "): { url: string; playbackRate: number } | null {",
        "  const clean = normalizeTtsKeyText(text);",
        "  if (!clean) return null;",
        "",
        "  const exact = STATIC_TTS_FILES[`${rate}|${clean}`];",
        "  if (exact) return { url: exact, playbackRate: 1.0 };",
        "",
        "  const isSlow = rate.startsWith('-2');",
        "  if (isSlow) {",
        "    const nativeSlow = STATIC_TTS_FILES[`-25%|${clean}`];",
        "    if (nativeSlow) return { url: nativeSlow, playbackRate: 1.0 };",
        "    const normalBase = STATIC_TTS_FILES[`-10%|${clean}`];",
        "    if (normalBase) return { url: normalBase, playbackRate: 0.78 };",
        "  }",
        "",
        "  const normalFallback = STATIC_TTS_FILES[`-10%|${clean}`];",
        "  if (normalFallback) {",
        "    return { url: normalFallback, playbackRate: rate === '+0%' ? 1.08 : 1.0 };",
        "  }",
        "",
        "  const slowFallback = STATIC_TTS_FILES[`-25%|${clean}`];",
        "  if (slowFallback) {",
        "    return { url: slowFallback, playbackRate: 1.15 };",
        "  }",
        "",
        "  return null;",
        "}",
        "",
    ]
    MANIFEST_OUT.write_text("\n".join(lines), encoding="utf-8")
    return missing


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--concurrency", type=int, default=8)
    args = parser.parse_args()

    neural_clips, slow_word_texts = collect_required_clips()
    AUDIO_OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Clean any stale tmp files from interrupted runs
    for tmp in AUDIO_OUT_DIR.glob("*.tmp*"):
        tmp.unlink(missing_ok=True)

    already = sum(
        1 for r, t in neural_clips if is_valid_mp3(AUDIO_OUT_DIR / f"{clip_hash(r, t)}.mp3")
    )
    print(
        f"Neural clips required: {len(neural_clips)} (cached: {already}, to generate: {len(neural_clips) - already}) "
        f"+ {len(slow_word_texts)} local slow word clips",
        flush=True,
    )

    if args.dry_run:
        return 0

    t0 = time.perf_counter()
    sem = asyncio.Semaphore(max(1, args.concurrency))
    failed: list[tuple[str, str, str]] = []
    done = 0

    async def worker(rate: str, text: str) -> None:
        nonlocal done
        fid = clip_hash(rate, text)
        out_path = AUDIO_OUT_DIR / f"{fid}.mp3"
        ok, status = await generate_clip(sem, rate, text, out_path)
        done += 1
        if not ok:
            failed.append((rate, text, status))
            print(f"[{done}/{len(neural_clips)}] FAIL {rate} {text!r}: {status}", flush=True)
        elif done % 50 == 0 or done == len(neural_clips):
            elapsed = time.perf_counter() - t0
            print(f"[{done}/{len(neural_clips)}] Progress ok ({elapsed:.1f}s)", flush=True)

    await asyncio.gather(*(worker(r, t) for r, t in neural_clips))

    # Sequential retry pass for any stragglers
    if failed:
        print(f"Retrying {len(failed)} failed clips sequentially...", flush=True)
        still_failed = []
        seq_sem = asyncio.Semaphore(1)
        for rate, text, _ in failed:
            fid = clip_hash(rate, text)
            out_path = AUDIO_OUT_DIR / f"{fid}.mp3"
            await asyncio.sleep(0.6)
            ok, status = await generate_clip(seq_sem, rate, text, out_path, max_attempts=6)
            if not ok:
                still_failed.append((rate, text, status))
                print(f"  STILL FAILED {rate} {text!r}: {status}", flush=True)
            else:
                print(f"  RECOVERED {rate} {text!r}: {status}", flush=True)
        failed = still_failed

    # Derive all 139 slow -25% word MP3s locally with ffmpeg atempo=0.82
    slow_ok = 0
    for word_text in slow_word_texts:
        normal_path = AUDIO_OUT_DIR / f"{clip_hash('-10%', word_text)}.mp3"
        slow_path = AUDIO_OUT_DIR / f"{clip_hash('-25%', word_text)}.mp3"
        if derive_slow_mp3(normal_path, slow_path):
            slow_ok += 1
    print(f"Derived local slow -25% word MP3s: {slow_ok}/{len(slow_word_texts)}", flush=True)

    all_clips = sorted(set(neural_clips) | {("-25%", w) for w in slow_word_texts})
    missing = write_manifest(all_clips)
    total_bytes = sum(p.stat().st_size for p in AUDIO_OUT_DIR.glob("*.mp3"))
    print(
        f"Finished in {time.perf_counter() - t0:.1f}s | total_manifest={len(all_clips) - missing}/{len(all_clips)} | "
        f"missing={missing} | total_mb={total_bytes / (1024 * 1024):.2f} MB",
        flush=True,
    )
    return 1 if missing > 0 else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
