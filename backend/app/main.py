"""FastAPI entrypoint for Bangla speech-to-text transcription and word alignment."""

from contextlib import asynccontextmanager
import os
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.asr import BanglaWav2Vec2ASR, ConformerBanglaASR, build_asr_engine
from app.audio import cleaned_wav_file
from app.compare import align_bangla_sentences

DEFAULT_ORIGINS = [
    "http://localhost:4321",
    "http://127.0.0.1:4321",
    "https://kothaboli.navojatralabs.com",
]


def _allowed_origins() -> list[str]:
    extra = os.getenv("ASR_ALLOWED_ORIGINS", "")
    parsed = [item.strip() for item in extra.split(",") if item.strip()]
    return list(dict.fromkeys([*DEFAULT_ORIGINS, *parsed]))


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Preload ASR model once at startup so inference stays warm in VRAM."""
    app.state.asr = build_asr_engine()
    yield


app = FastAPI(
    title="Kotha Boli Bangla ASR API",
    version="0.3.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class HealthResponse(BaseModel):
    status: str
    model_id: str
    device: str


class TranscribeResponse(BaseModel):
    spoken_text: str
    model_id: str
    device: str
    audio_ms: int
    latency_ms: int


class CompareRequest(BaseModel):
    desired_sentence: str = Field(..., min_length=1)
    spoken_text: str = Field(default="")


class CompareTokenResponse(BaseModel):
    index: int
    spoken: str
    expected: str
    status: str
    is_wrong: bool
    error_pattern: str | None = None


class CompareResponse(BaseModel):
    desired_sentence: str
    spoken_transcript: str
    total_words: int
    matched_count: int
    wrong_count: int
    accuracy_pct: int
    easy_sounds: list[str]
    tokens: list[CompareTokenResponse]


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Confirm API liveness and loaded ASR engine."""
    asr: ConformerBanglaASR | BanglaWav2Vec2ASR = app.state.asr
    return HealthResponse(
        status="ok",
        model_id=asr.model_id,
        device=asr.device,
    )


@app.post("/api/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(
    file: Annotated[UploadFile, File(description="Recorded spoken Bangla audio clip")],
) -> TranscribeResponse:
    """Clean uploaded audio with ffmpeg and transcribe via greedy CTC."""
    payload = await file.read()
    suffix = Path(file.filename or "recording.webm").suffix or ".webm"

    try:
        with cleaned_wav_file(payload, suffix=suffix) as (wav_path, audio_ms):
            asr: ConformerBanglaASR | BanglaWav2Vec2ASR = app.state.asr
            result = asr.transcribe_file(wav_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return TranscribeResponse(
        spoken_text=result.spoken_text,
        model_id=result.model_id,
        device=result.device,
        audio_ms=audio_ms,
        latency_ms=result.latency_ms,
    )


@app.post("/api/compare", response_model=CompareResponse)
def compare_utterance(body: CompareRequest) -> CompareResponse:
    """Align spoken Bangla transcript against the desired prompt sentence."""
    result = align_bangla_sentences(body.desired_sentence, body.spoken_text)
    return CompareResponse(
        desired_sentence=result.desired_sentence,
        spoken_transcript=result.spoken_transcript,
        total_words=result.total_words,
        matched_count=result.matched_count,
        wrong_count=result.wrong_count,
        accuracy_pct=result.accuracy_pct,
        easy_sounds=result.easy_sounds,
        tokens=[
            CompareTokenResponse(
                index=tok.index,
                spoken=tok.spoken,
                expected=tok.expected,
                status=tok.status,
                is_wrong=tok.is_wrong,
                error_pattern=tok.error_pattern,
            )
            for tok in result.tokens
        ],
    )
