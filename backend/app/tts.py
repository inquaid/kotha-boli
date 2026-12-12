"""Disk-cached Bangladeshi Bangla neural TTS powered by edge-tts with retry resilience."""

import asyncio
import hashlib
import os
from pathlib import Path
import re
import unicodedata

import edge_tts

DEFAULT_VOICE = "bn-BD-NabanitaNeural"
FALLBACK_VOICE = "bn-BD-PradeepNeural"
ALLOWED_VOICES = frozenset({DEFAULT_VOICE, FALLBACK_VOICE})
RATE_RE = re.compile(r"^[+-]\d{1,2}%$")
MAX_TEXT_LEN = 120
MAX_ATTEMPTS = 4
ATTEMPT_TIMEOUT_S = 8.0


def _cache_dir() -> Path:
    path = Path(os.getenv("TTS_CACHE_DIR", "/tmp/kotha_tts"))
    path.mkdir(parents=True, exist_ok=True)
    return path


def sanitize_tts_text(text: str) -> str:
    """Normalize Bangla Unicode and convert UI flow arrows into natural spoken pauses."""
    normalized = unicodedata.normalize("NFC", text).replace("→", ", ")
    return " ".join(normalized.strip().split())


def _sanitize_rate(rate: str) -> str:
    cleaned = rate.strip()
    if not RATE_RE.match(cleaned):
        return "-10%"
    val = int(cleaned[:-1])
    clamped = max(-40, min(20, val))
    return f"{clamped:+d}%"


async def _synthesize_once(
    text: str,
    voice: str,
    rate: str,
    tmp_file: Path,
) -> bytes:
    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate,
    )
    await asyncio.wait_for(communicate.save(str(tmp_file)), timeout=ATTEMPT_TIMEOUT_S)
    if not tmp_file.exists() or tmp_file.stat().st_size < 512:
        tmp_file.unlink(missing_ok=True)
        raise RuntimeError("TTS synthesis returned empty or truncated audio.")
    return tmp_file.read_bytes()


async def synthesize_bangla_mp3(
    text: str,
    rate: str = "-10%",
    voice: str = DEFAULT_VOICE,
) -> bytes:
    """Synthesize Bangla MP3 audio with persistent SHA-256 disk caching and backoff retries."""
    cleaned_text = sanitize_tts_text(text)
    if not cleaned_text or len(cleaned_text) > MAX_TEXT_LEN:
        raise ValueError(f"TTS text must be between 1 and {MAX_TEXT_LEN} characters.")

    safe_voice = voice if voice in ALLOWED_VOICES else DEFAULT_VOICE
    safe_rate = _sanitize_rate(rate)

    cache_key = hashlib.sha256(
        f"{safe_voice}|{safe_rate}|{cleaned_text}".encode("utf-8")
    ).hexdigest()
    target_file = _cache_dir() / f"{cache_key}.mp3"

    if target_file.exists() and target_file.stat().st_size >= 512:
        return target_file.read_bytes()

    last_error: Exception | None = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        active_voice = (
            FALLBACK_VOICE
            if attempt == MAX_ATTEMPTS and safe_voice == DEFAULT_VOICE
            else safe_voice
        )
        tmp_file = target_file.with_suffix(f".tmp.{attempt}")
        try:
            data = await _synthesize_once(
                text=cleaned_text,
                voice=active_voice,
                rate=safe_rate,
                tmp_file=tmp_file,
            )
            tmp_file.replace(target_file)
            return data
        except Exception as exc:
            tmp_file.unlink(missing_ok=True)
            last_error = exc
            if attempt < MAX_ATTEMPTS:
                await asyncio.sleep(0.6 * attempt)

    raise RuntimeError(f"Edge TTS failed after {MAX_ATTEMPTS} attempts: {last_error}")
