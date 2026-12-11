"""Audio decoding and speech cleanup via ffmpeg to 16 kHz mono PCM WAV."""

from contextlib import contextmanager
from pathlib import Path
import subprocess
import tempfile
from typing import Iterator

import numpy as np
import soundfile as sf

TARGET_SAMPLE_RATE = 16_000
MIN_SAMPLES = int(TARGET_SAMPLE_RATE * 0.15)

# Bandpass cuts desk/fan hum; afftdn gently suppresses steady noise;
# loudnorm levels volume across long sentences; silenceremove trims dead tails.
CLEANUP_FILTER = (
    "highpass=f=80,lowpass=f=7600,afftdn=nf=-25,"
    "loudnorm=I=-16:TP=-1.5:LRA=11,"
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.1"
    ":stop_periods=-1:stop_duration=0.35:stop_threshold=-42dB"
)
GENTLE_FILTER = "highpass=f=80,lowpass=f=7600,loudnorm=I=-16:TP=-1.5:LRA=11"


def _run_ffmpeg(in_path: Path, out_path: Path, audio_filter: str) -> None:
    proc = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(in_path),
            "-af",
            audio_filter,
            "-ac",
            "1",
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-sample_fmt",
            "s16",
            str(out_path),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0 or not out_path.exists():
        detail = proc.stderr.strip() or "ffmpeg failed to decode audio"
        raise ValueError(f"Audio decode failed: {detail}")


@contextmanager
def cleaned_wav_file(
    audio_bytes: bytes,
    suffix: str = ".webm",
) -> Iterator[tuple[Path, int]]:
    """Normalize uploaded audio to a temporary 16 kHz mono WAV file path."""
    if not audio_bytes:
        raise ValueError("Uploaded audio payload is empty.")

    safe_suffix = suffix if suffix.startswith(".") and len(suffix) <= 10 else ".webm"

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = Path(tmp_dir)
        in_path = tmp_path / f"input{safe_suffix}"
        out_path = tmp_path / "normalized.wav"
        in_path.write_bytes(audio_bytes)

        _run_ffmpeg(in_path, out_path, CLEANUP_FILTER)
        samples, sample_rate = sf.read(out_path, dtype="float32")

        # Fallback without silenceremove if quiet speaker audio was trimmed below minimum.
        if len(samples) < MIN_SAMPLES:
            _run_ffmpeg(in_path, out_path, GENTLE_FILTER)
            samples, sample_rate = sf.read(out_path, dtype="float32")

        if samples.ndim > 1:
            samples = samples.mean(axis=1)
            sf.write(out_path, samples, TARGET_SAMPLE_RATE, subtype="PCM_16")

        if sample_rate != TARGET_SAMPLE_RATE:
            raise ValueError(f"Expected {TARGET_SAMPLE_RATE} Hz audio, got {sample_rate} Hz.")

        if len(samples) < MIN_SAMPLES:
            raise ValueError(
                "Recording is too short. Please speak clearly for at least half a second."
            )

        duration_ms = int(round((len(samples) / TARGET_SAMPLE_RATE) * 1000))
        yield out_path, duration_ms


def normalize_to_16k_mono(audio_bytes: bytes, suffix: str = ".webm") -> tuple[np.ndarray, int]:
    """Decode uploaded audio bytes into normalized 16 kHz mono float32 samples."""
    with cleaned_wav_file(audio_bytes, suffix=suffix) as (wav_path, duration_ms):
        samples, _ = sf.read(wav_path, dtype="float32")
    return np.ascontiguousarray(samples, dtype=np.float32), duration_ms
