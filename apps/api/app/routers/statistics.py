from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_current_user
from app.repository import build_statistics_grade, build_statistics_summary
from app.schemas import StatisticsGradeResponse

router = APIRouter(prefix="/api/statistics", tags=["statistics"], dependencies=[Depends(get_current_user)])


@router.get("/summary")
def get_statistics_summary(
    site_id: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
) -> dict[str, object]:
    return build_statistics_summary(site_id=site_id, date_from=date_from, date_to=date_to)


@router.get("/grade", response_model=StatisticsGradeResponse)
def get_statistics_grade(
    site_id: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
) -> StatisticsGradeResponse:
    return build_statistics_grade(site_id=site_id, date_from=date_from, date_to=date_to)
