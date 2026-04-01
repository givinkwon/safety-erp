from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import get_current_user
from app.repository import build_safety_budget_summary, create_safety_budget_item, list_safety_budget, update_safety_budget_item
from app.schemas import SafetyBudgetCreateRequest, SafetyBudgetItem, SafetyBudgetSummaryResponse, SafetyBudgetUpdateRequest

router = APIRouter(prefix="/api/safety-budget", tags=["safety-budget"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[SafetyBudgetItem])
def get_budget(site_id: str | None = Query(default=None)) -> list[SafetyBudgetItem]:
    return list_safety_budget(site_id)


@router.get("/summary", response_model=SafetyBudgetSummaryResponse)
def get_budget_summary(site_id: str | None = Query(default=None)) -> SafetyBudgetSummaryResponse:
    return build_safety_budget_summary(site_id)


@router.post("", response_model=SafetyBudgetItem)
def post_budget(payload: SafetyBudgetCreateRequest) -> SafetyBudgetItem:
    return create_safety_budget_item(payload.model_dump(mode="json"))


@router.patch("/{budget_id}", response_model=SafetyBudgetItem)
def patch_budget(budget_id: str, payload: SafetyBudgetUpdateRequest) -> SafetyBudgetItem:
    item = update_safety_budget_item(budget_id, payload.model_dump(mode="json", exclude_unset=True))
    if item is None:
        raise HTTPException(status_code=404, detail="Safety budget item not found")
    return item
