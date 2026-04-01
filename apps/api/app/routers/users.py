from __future__ import annotations

from fastapi import APIRouter, Depends

from app.db import mongo
from app.dependencies import get_current_user
from app.schemas import User

router = APIRouter(prefix="/api/users", tags=["users"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[User])
def list_users() -> list[User]:
    return [
        User(**{key: value for key, value in document.items() if key not in {"_id", "password_hash"}})
        for document in mongo.get_collection("users").find()
    ]

