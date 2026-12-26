from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from jose import jwt

from schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/token", response_model=TokenResponse)
def issue_token(payload: LoginRequest):
    expected_user = os.getenv("DEMO_USER", "demo")
    expected_password = os.getenv("DEMO_PASSWORD", "demo")
    if payload.username != expected_user or payload.password != expected_password:
        raise HTTPException(status_code=401, detail="Wrong username or password")

    ttl_minutes = int(os.getenv("JWT_TTL_MINUTES", "60"))
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {"sub": payload.username, "iat": now, "exp": now + timedelta(minutes=ttl_minutes)},
        os.getenv("JWT_SECRET", "development-secret"),
        algorithm=os.getenv("JWT_ALGORITHM", "HS256"),
    )
    return {"access_token": token, "expires_in": ttl_minutes * 60}
