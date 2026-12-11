"""Disk-cached Bangladeshi Bangla neural TTS powered by edge-tts."""

import hashlib
import os
from pathlib import Path
import re

import edge_tts

DEFAULT_VOICE = "bn-BD-NabanitaNeural"
ALLOWED_VOICES = frozenset({"bn-BD-NabanitaNeural", "bn-BD-PradeepNeural"})
RATE_RE = re.compile(r"^[+-]\d{1,2}%$")
MAX_TEXT_LEN = 120


def _cache_dir() -> Path:
    path = Path(os.getenv("TTS_CACHE_DIR", "/tmp/kotha_tts"))
    path.mkdir(parents=True, exist_ok=True)
    return path


def _sanitize_rate(rate: str) -> str:
    cleaned = rate.strip()
    if not RATE_RE.match(cleaned):
        return "-10%"
    val = int(cleaned[:-1])
    clamped = max(-40, min(20, val))
    return f"{clamped:+d}%"


async def synthesize_bangla_mp3(
    text: str,
    rate: str = "-10%",
    voice: str = DEFAULT_VOICE,
) -> bytes:
    """Synthesize Bangla MP3 audio with persistent SHA-256 disk caching."""
    cleaned_text = " ".join(text.strip().split())
    if not cleaned_text or len(cleaned_text) > MAX_TEXT_LEN:
        raise ValueError(f"TTS text must be between 1 and {MAX_TEXT_LEN} characters.")

    safe_voice = voice if voice in ALLOWED_VOICES else DEFAULT_VOICE
    safe_rate = _sanitize_rate(rate)

    cache_key = hashlib.sha256(
        f"{safe_voice}|{safe_rate}|{cleaned_text}".encode("utf-8")
    ).hexdigest()
    target_file = _cache_dir() / f"{cache_key}.mp3"

    if target_file.exists() and target_file.stat().st_size > 256:
        return target_file.read_bytes()

    communicate = edge_tts.Communicate(
        text=cleaned_text,
        voice=safe_voice,
        rate=safe_rate,
    )
    tmp_file = target_file.with_suffix(".tmp")
    await communicate.save(str(tmp_file))
    if not tmp_file.exists() or tmp_file.stat().st_size < 128:
        tmp_file.unlink(missing_ok=True)
        raise RuntimeError("TTS synthesis returned empty audio.")

    tmp_file.replace(target_file)
    return target_file.read_bytes()
