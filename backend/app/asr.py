"""Bangla speech recognizers with greedy CTC decoding (Conformer-120M primary, Wav2Vec2 fallback)."""

from dataclasses import dataclass
import hashlib
import os
from pathlib import Path
import time
import unicodedata

import soundfile as sf
import torch

from app.audio import TARGET_SAMPLE_RATE

CONFORMER_REPO_ID = "kazalbrur/bangla-asr-conformer-120m-dialects"
CONFORMER_FILENAME = "bangla-stt-conformer-120m-dialects.nemo"
CONFORMER_SHA256 = "c79297cb5b7d0ac5b85dd19312057c1564d4e157a22703bef1834a7fb2e8610f"
WAV2VEC2_MODEL_ID = "arijitx/wav2vec2-xls-r-300m-bengali"


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


@dataclass(slots=True)
class TranscribeResult:
    """Result returned by the active acoustic CTC decoder."""

    spoken_text: str
    model_id: str
    device: str
    latency_ms: int


class ConformerBanglaASR:
    """Greedy BPE-CTC Conformer model (no LM autocorrect) running via NVIDIA NeMo."""

    def __init__(self, repo_id: str = CONFORMER_REPO_ID) -> None:
        os.environ.setdefault("TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD", "1")
        from huggingface_hub import hf_hub_download
        import nemo.collections.asr as nemo_asr

        self.model_id = repo_id
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        nemo_path = Path(hf_hub_download(repo_id=repo_id, filename=CONFORMER_FILENAME))
        actual_sha = _sha256_file(nemo_path)
        if actual_sha != CONFORMER_SHA256:
            raise RuntimeError(
                f"Checkpoint SHA-256 mismatch for {CONFORMER_FILENAME}: {actual_sha}"
            )

        self.model = nemo_asr.models.ASRModel.restore_from(
            str(nemo_path),
            map_location=self.device,
        )
        if self.device == "cuda":
            self.model = self.model.to("cuda")
        self.model.eval()

    def transcribe_file(self, wav_path: Path) -> TranscribeResult:
        """Transcribe a normalized 16 kHz mono WAV file path via greedy BPE-CTC."""
        start = time.perf_counter()

        with torch.inference_mode():
            outputs = self.model.transcribe([str(wav_path)])

        raw_item = outputs[0] if outputs else ""
        raw_text = raw_item.text if hasattr(raw_item, "text") else str(raw_item)
        normalized = unicodedata.normalize("NFC", raw_text)
        spoken_text = " ".join(normalized.split())
        latency_ms = int(round((time.perf_counter() - start) * 1000))

        return TranscribeResult(
            spoken_text=spoken_text,
            model_id=self.model_id,
            device=self.device,
            latency_ms=latency_ms,
        )


class BanglaWav2Vec2ASR:
    """Fallback native-Windows Wav2Vec2 CTC recognizer running in float32."""

    def __init__(self, model_id: str = WAV2VEC2_MODEL_ID) -> None:
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

        self.model_id = model_id
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.processor = Wav2Vec2Processor.from_pretrained(model_id)
        self.model = Wav2Vec2ForCTC.from_pretrained(
            model_id,
            dtype=torch.float32,
        ).to(self.device)
        self.model.eval()

    def transcribe_file(self, wav_path: Path) -> TranscribeResult:
        """Read normalized 16 kHz mono WAV and run float32 greedy character CTC."""
        start = time.perf_counter()
        samples, _ = sf.read(wav_path, dtype="float32")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)

        inputs = self.processor(
            samples,
            sampling_rate=TARGET_SAMPLE_RATE,
            return_tensors="pt",
            padding=True,
        )
        input_values = inputs["input_values"].to(device=self.device, dtype=torch.float32)
        attention_mask = inputs.get("attention_mask")
        model_kwargs = {"input_values": input_values}
        if attention_mask is not None:
            model_kwargs["attention_mask"] = attention_mask.to(device=self.device)

        with torch.inference_mode():
            logits = self.model(**model_kwargs).logits

        predicted_ids = torch.argmax(logits, dim=-1)
        raw_text = self.processor.batch_decode(predicted_ids)[0]
        normalized = unicodedata.normalize("NFC", raw_text)
        spoken_text = " ".join(normalized.split())
        latency_ms = int(round((time.perf_counter() - start) * 1000))

        return TranscribeResult(
            spoken_text=spoken_text,
            model_id=self.model_id,
            device=self.device,
            latency_ms=latency_ms,
        )


def build_asr_engine() -> ConformerBanglaASR | BanglaWav2Vec2ASR:
    """Instantiate configured ASR engine (Conformer-120M default, Wav2Vec2 fallback)."""
    engine = os.getenv("ASR_ENGINE", "conformer").strip().lower()
    if engine == "wav2vec2":
        return BanglaWav2Vec2ASR()
    return ConformerBanglaASR()
