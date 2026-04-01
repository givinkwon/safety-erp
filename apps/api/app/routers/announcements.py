from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_current_user
from app.repository import list_announcements
from app.schemas import Announcement

router = APIRouter(prefix="/api/announcements", tags=["announcements"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[Announcement])
def get_announcements() -> list[Announcement]:
    return list_announcements()

