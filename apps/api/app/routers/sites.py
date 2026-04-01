from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user
from app.repository import build_dashboard, list_partner_companies, list_sites
from app.schemas import DashboardResponse, PartnerCompaniesResponse, Site

router = APIRouter(prefix="/api/sites", tags=["sites"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[Site])
def get_sites() -> list[Site]:
    return list_sites()


@router.get("/current/dashboard", response_model=DashboardResponse)
def get_current_dashboard() -> DashboardResponse:
    return build_dashboard("site-travelodge")


@router.get("/{site_id}/partners", response_model=PartnerCompaniesResponse)
def get_site_partners(site_id: str) -> PartnerCompaniesResponse:
    partners = list_partner_companies(site_id)
    if not partners:
        raise HTTPException(status_code=404, detail="No partner companies found for site")
    return PartnerCompaniesResponse(items=partners)

