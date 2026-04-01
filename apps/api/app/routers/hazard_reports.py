from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_current_user
from app.repository import get_hazard_report_by_id, list_hazard_reports, update_hazard_report
from app.schemas import HazardReport, HazardReportUpdateRequest, User

router = APIRouter(prefix="/api/hazard-reports", tags=["hazard_reports"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[HazardReport])
def get_hazard_reports(
    site_id: str | None = None,
    status: str | None = Query(default=None, pattern="^(received|reviewing|resolved)?$"),
    worker_id: str | None = None,
    q: str | None = None,
) -> list[HazardReport]:
    return list_hazard_reports(site_id=site_id, status=status, worker_id=worker_id, q=q)


@router.get("/{report_id}", response_model=HazardReport)
def get_hazard_report(report_id: str) -> HazardReport:
    report = get_hazard_report_by_id(report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    return report


@router.patch("/{report_id}", response_model=HazardReport)
def patch_hazard_report(
    report_id: str,
    payload: HazardReportUpdateRequest,
    current_user: User = Depends(get_current_user),
) -> HazardReport:
    report = update_hazard_report(
        report_id=report_id,
        status=payload.status,
        reviewer_name=current_user.name,
        review_note=payload.review_note,
    )
    if report is None:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    return report
