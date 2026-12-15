"""Password hashing and stateless HMAC bearer token helpers."""

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

_INSECURE_SECRETS = {
    "kotha-boli-dev-secret-change-in-prod",
    "pick_a_long_random_secret_string_at_least_32_chars",
    "change-me",
}


def _load_auth_secret() -> str:
    """Refuse to start without a strong, non-default signing secret."""
    secret = os.getenv("AUTH_SECRET", "").strip()
    if len(secret) < 32 or secret in _INSECURE_SECRETS:
        raise RuntimeError(
            "AUTH_SECRET must be set to a random, non-default string of at least 32 characters. "
            "Generate one with: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
        )
    return secret


AUTH_SECRET = _load_auth_secret()
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days

_bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash a plaintext password using scrypt with a random 16-byte salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=2**14,
        r=8,
        p=1,
    )
    return f"scrypt${salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify plaintext password against stored scrypt hash in constant time."""
    try:
        scheme, salt, expected_hex = stored_hash.split("$", 2)
    except ValueError:
        return False
    if scheme != "scrypt":
        return False
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=2**14,
        r=8,
        p=1,
    )
    return hmac.compare_digest(digest.hex(), expected_hex)


def _b64_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode(encoded + padding)


def create_access_token(user_id: str, role: str) -> str:
    """Sign a compact HMAC-SHA256 bearer token for the authenticated user."""
    payload = {
        "sub": user_id,
        "role": role,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    body = _b64_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(AUTH_SECRET.encode("utf-8"), body.encode("utf-8"), hashlib.sha256).digest()
    return f"{body}.{_b64_encode(sig)}"


def decode_access_token(token: str) -> dict[str, Any]:
    """Validate and decode an HMAC-SHA256 bearer token."""
    try:
        body, sig_b64 = token.split(".", 1)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid session token") from exc

    expected_sig = hmac.new(
        AUTH_SECRET.encode("utf-8"), body.encode("utf-8"), hashlib.sha256
    ).digest()
    if not hmac.compare_digest(_b64_encode(expected_sig), sig_b64):
        raise HTTPException(status_code=401, detail="Invalid session signature")

    try:
        payload = json.loads(_b64_decode(body).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Malformed session token") from exc

    if int(payload.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=401, detail="Session expired")

    return payload


def get_optional_token_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict[str, Any] | None:
    """Extract token claims when an Authorization header is present."""
    if credentials is None or not credentials.credentials:
        return None
    return decode_access_token(credentials.credentials)


def get_required_token_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict[str, Any]:
    """Require a valid Bearer token and return its claims."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Authentication required")
    return decode_access_token(credentials.credentials)
