from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user
from app.repository import (
    create_worker,
    create_worker_mobile_session,
    get_worker_activity,
    get_worker_profile,
    list_worker_profiles,
    send_worker_entry_sms,
)
from app.schemas import MessageLog, WorkerActivityResponse, WorkerMobileSessionIssueResponse, WorkerProfile, WorkerRegistrationRequest

router = APIRouter(prefix="/api/workers", tags=["workers"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[WorkerProfile])
def get_workers() -> list[WorkerProfile]:
    return list_worker_profiles()


@router.get("/{worker_id}", response_model=WorkerProfile)
def get_worker(worker_id: str) -> WorkerProfile:
    worker = get_worker_profile(worker_id)
    if worker is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return worker


@router.get("/{worker_id}/activity", response_model=WorkerActivityResponse)
def get_worker_activity_detail(worker_id: str) -> WorkerActivityResponse:
    activity = get_worker_activity(worker_id)
    if activity is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return activity


@router.post("/register", response_model=WorkerProfile)
def register_worker(payload: WorkerRegistrationRequest) -> WorkerProfile:
    return create_worker(payload.model_dump())


@router.post("/{worker_id}/mobile-entry", response_model=WorkerMobileSessionIssueResponse)
def issue_worker_mobile_entry(worker_id: str) -> WorkerMobileSessionIssueResponse:
    session = create_worker_mobile_session(worker_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return WorkerMobileSessionIssueResponse(session=session)


@router.post("/{worker_id}/mobile-entry/send", response_model=MessageLog)
def send_worker_mobile_entry(worker_id: str) -> MessageLog:
    message_log = send_worker_entry_sms(worker_id)
    if message_log is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return message_log
