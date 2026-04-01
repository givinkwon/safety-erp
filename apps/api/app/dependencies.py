from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.db import mongo
from app.repository import get_mobile_worker_by_id, get_user_by_id
from app.schemas import MobileWorkerIdentity, User
from app.security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)


def require_db() -> None:
    if mongo.database is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"MongoDB is unavailable: {mongo.error or 'unknown error'}",
        )


def _decode_token(credentials: HTTPAuthorizationCredentials | None) -> dict[str, str]:
    require_db()
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    try:
        return decode_access_token(credentials.credentials)
    except Exception as exc:  # pragma: no cover
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> User:
    payload = _decode_token(credentials)
    if payload.get("kind") == "mobile_worker":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Admin token required")
    user = get_user_by_id(payload["sub"])
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


def get_current_mobile_worker(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> MobileWorkerIdentity:
    payload = _decode_token(credentials)
    if payload.get("kind") != "mobile_worker":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Worker token required")
    worker = get_mobile_worker_by_id(payload["sub"])
    if worker is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Worker not found")
    return worker
