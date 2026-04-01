from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user, require_db
from app.repository import get_user_by_email
from app.schemas import AuthenticatedUserResponse, LoginRequest, LoginResponse, User
from app.security import create_access_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    require_db()
    user_document = get_user_by_email(payload.email)
    if user_document is None or not verify_password(payload.password, user_document["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user = User(**{key: value for key, value in user_document.items() if key not in {"_id", "password_hash"}})
    access_token = create_access_token(user.id, user.email, user.role.value)
    return LoginResponse(access_token=access_token, user=user)


@router.get("/me", response_model=AuthenticatedUserResponse)
def get_authenticated_user(current_user: User = Depends(get_current_user)) -> AuthenticatedUserResponse:
    return AuthenticatedUserResponse(user=current_user)

