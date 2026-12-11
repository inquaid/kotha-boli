"""FastAPI entrypoint for Bangla ASR, DP word comparison, clinical lexicon, and TTS."""

from contextlib import asynccontextmanager
import os
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, Query, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.asr import BanglaWav2Vec2ASR, ConformerBanglaASR, build_asr_engine
from app.audio import cleaned_wav_file
from app.compare import align_bangla_sentences
from app.lexicon import (
    PREDEFINED_SENTENCES,
    build_word_therapy_plan,
    unique_lexicon_words,
)
from app.tts import DEFAULT_VOICE, synthesize_bangla_mp3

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
    title="Kotha Boli Bangla Speech Therapy API",
    version="0.4.0",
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


class SentenceItemResponse(BaseModel):
    id: str
    text: str


class SentencesResponse(BaseModel):
    sentence_count: int
    unique_word_count: int
    sentences: list[SentenceItemResponse]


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


class ClinicalStepResponse(BaseModel):
    id: str
    stage_type: str
    syllable: str
    contrast_text: str | None = None
    speech_rate: str
    cue_bn: str
    cue_en: str


class WordTherapyPlanResponse(BaseModel):
    expected_word: str
    spoken_word: str
    mismatch_type: str
    articulation_rig: str
    phonation: str
    articulation_label_bn: str
    articulation_label_en: str
    placement_cue_bn: str
    placement_cue_en: str
    carrier_phrase: str
    steps: list[ClinicalStepResponse]


class CompareResponse(BaseModel):
    desired_sentence: str
    spoken_transcript: str
    total_words: int
    matched_count: int
    wrong_count: int
    accuracy_pct: int
    easy_sounds: list[str]
    tokens: list[CompareTokenResponse]
    therapy_plans: list[WordTherapyPlanResponse]


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Confirm API liveness and loaded ASR engine."""
    asr: ConformerBanglaASR | BanglaWav2Vec2ASR = app.state.asr
    return HealthResponse(
        status="ok",
        model_id=asr.model_id,
        device=asr.device,
    )


@app.get("/api/sentences", response_model=SentencesResponse)
def list_sentences() -> SentencesResponse:
    """Return the 32 predefined short Bangla sentences and unique lexicon size."""
    return SentencesResponse(
        sentence_count=len(PREDEFINED_SENTENCES),
        unique_word_count=len(unique_lexicon_words()),
        sentences=[SentenceItemResponse(**item) for item in PREDEFINED_SENTENCES],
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
    """Align spoken Bangla transcript and attach clinical 5-step therapy plans."""
    result = align_bangla_sentences(body.desired_sentence, body.spoken_text)

    plans: list[WordTherapyPlanResponse] = []
    for tok in result.tokens:
        if tok.status in ("substituted", "omitted"):
            plan = build_word_therapy_plan(
                expected_word=tok.expected,
                spoken_word=tok.spoken,
                mismatch_type=tok.status,
                sentence_text=result.desired_sentence,
            )
            plans.append(
                WordTherapyPlanResponse(
                    expected_word=plan.expected_word,
                    spoken_word=plan.spoken_word,
                    mismatch_type=plan.mismatch_type,
                    articulation_rig=plan.articulation_rig,
                    phonation=plan.phonation,
                    articulation_label_bn=plan.articulation_label_bn,
                    articulation_label_en=plan.articulation_label_en,
                    placement_cue_bn=plan.placement_cue_bn,
                    placement_cue_en=plan.placement_cue_en,
                    carrier_phrase=plan.carrier_phrase,
                    steps=[
                        ClinicalStepResponse(
                            id=s.id,
                            stage_type=s.stage_type,
                            syllable=s.syllable,
                            contrast_text=s.contrast_text,
                            speech_rate=s.speech_rate,
                            cue_bn=s.cue_bn,
                            cue_en=s.cue_en,
                        )
                        for s in plan.steps
                    ],
                )
            )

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
        therapy_plans=plans,
    )


@app.get("/api/tts")
async def tts_audio(
    text: Annotated[str, Query(min_length=1, max_length=120)],
    rate: Annotated[str, Query()] = "-10%",
    voice: Annotated[str, Query()] = DEFAULT_VOICE,
) -> Response:
    """Return disk-cached Bangladeshi Bangla neural MP3 audio for therapy cues."""
    try:
        audio_bytes = await synthesize_bangla_mp3(text=text, rate=rate, voice=voice)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Bangla TTS unavailable: {exc}",
        ) from exc

    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )
