FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    UV_SYSTEM_PYTHON=1 \
    UV_HTTP_TIMEOUT=300 \
    UV_CONCURRENT_DOWNLOADS=2 \
    TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD=1 \
    ASR_ENGINE=conformer \
    HF_HOME=/root/.cache/huggingface

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    git \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Use BuildKit cache and conservative concurrency so multi-hundred-MB CUDA wheels don't time out
RUN --mount=type=cache,target=/root/.cache/uv \
    uv pip install --system \
    "torch>=2.7.0" --index-url https://download.pytorch.org/whl/cu128

COPY pyproject.toml .
RUN --mount=type=cache,target=/root/.cache/uv \
    uv pip install --system \
    --index-strategy unsafe-best-match \
    --extra-index-url https://download.pytorch.org/whl/cu128 \
    "setuptools>=79.0.0" \
    "fastapi>=0.115.0" \
    "uvicorn[standard]>=0.32.0" \
    "python-multipart>=0.0.12" \
    "soundfile>=0.13.0" \
    "numpy>=1.26.0" \
    "huggingface-hub>=0.24.0" \
    "nemo_toolkit[asr]>=2.3.0"

RUN --mount=type=cache,target=/root/.cache/uv \
    uv pip install --system "edge-tts>=7.0.0" "sqlmodel>=0.0.22" "psycopg[binary]>=3.2.0"

COPY app ./app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
