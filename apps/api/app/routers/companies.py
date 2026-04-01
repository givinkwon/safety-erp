from __future__ import annotations

from fastapi import APIRouter, Depends

from app.db import mongo
from app.dependencies import get_current_user
from app.schemas import Company

router = APIRouter(prefix="/api/companies", tags=["companies"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[Company])
def list_companies() -> list[Company]:
    return [Company(**{key: value for key, value in document.items() if key != "_id"}) for document in mongo.get_collection("companies").find()]

