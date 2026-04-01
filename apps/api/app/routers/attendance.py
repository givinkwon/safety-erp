from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_mobile_worker, get_current_user
from app.repository import check_in_worker, check_out_worker, get_worker_today_attendance
from app.schemas import AttendanceActionRequest, AttendanceRecord, MobileWorkerIdentity, User

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


@router.post("/check-in", response_model=AttendanceRecord)
def check_in(payload: AttendanceActionRequest, _: User = Depends(get_current_user)) -> AttendanceRecord:
    record = check_in_worker(payload.worker_id, "admin")
    if record is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return AttendanceRecord(**record)


@router.post("/check-out", response_model=AttendanceRecord)
def check_out(payload: AttendanceActionRequest, _: User = Depends(get_current_user)) -> AttendanceRecord:
    record = check_out_worker(payload.worker_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Active attendance record not found")
    return AttendanceRecord(**record)


@router.get("/me/today", response_model=AttendanceRecord | None)
def get_my_today_attendance(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> AttendanceRecord | None:
    record = get_worker_today_attendance(worker.worker_id)
    return AttendanceRecord(**record) if record else None

