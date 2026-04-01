from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user
from app.repository import list_approval_requests, submit_document_for_approval, update_approval
from app.schemas import (
    ApprovalActionResponse,
    ApprovalDecisionRequest,
    ApprovalRequest,
    DocumentStatus,
    User,
)

router = APIRouter(prefix="/api/approvals", tags=["approvals"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[ApprovalRequest])
def get_approvals() -> list[ApprovalRequest]:
    return list_approval_requests()


@router.post("/{document_id}/submit", response_model=ApprovalActionResponse)
def submit_approval(document_id: str, current_user: User = Depends(get_current_user)) -> ApprovalActionResponse:
    approval = submit_document_for_approval(document_id, current_user)
    if approval is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return ApprovalActionResponse(id=approval.id, status=approval.status)


@router.post("/{approval_id}/approve", response_model=ApprovalActionResponse)
def approve_document(
    approval_id: str,
    payload: ApprovalDecisionRequest | None = None,
    current_user: User = Depends(get_current_user),
) -> ApprovalActionResponse:
    approval = update_approval(approval_id, DocumentStatus.approved, current_user, payload.decision_note if payload else None)
    if approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return ApprovalActionResponse(id=approval.id, status=approval.status)


@router.post("/{approval_id}/reject", response_model=ApprovalActionResponse)
def reject_document(
    approval_id: str,
    payload: ApprovalDecisionRequest | None = None,
    current_user: User = Depends(get_current_user),
) -> ApprovalActionResponse:
    approval = update_approval(approval_id, DocumentStatus.rejected, current_user, payload.decision_note if payload else None)
    if approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return ApprovalActionResponse(id=approval.id, status=approval.status)

