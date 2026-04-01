from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_mobile_worker
from app.repository import (
    acknowledge_document,
    check_in_worker,
    check_out_worker,
    create_hazard_report,
    create_mobile_auth_challenge,
    get_mobile_me,
    get_mobile_notices,
    get_mobile_today_brief,
    get_mobile_worker_view,
    sign_education,
    sign_tbm,
    verify_worker_mobile_entry,
    verify_mobile_auth_challenge,
)
from app.schemas import (
    HazardReport,
    HazardReportCreateRequest,
    AttendanceRecord,
    MobileAuthChallenge,
    MobileAuthRequest,
    MobileAuthVerifyRequest,
    MobileAuthVerifyResponse,
    MobileDocumentAcknowledgementRequest,
    MobileNotice,
    MobileSignRequest,
    MobileSignResponse,
    MobileTodayBrief,
    WorkerMobileEntryRequest,
    MobileWorkerIdentity,
    MobileWorkerView,
)
from app.security import decode_access_token

router = APIRouter(prefix="/api/mobile", tags=["mobile"])


@router.post("/auth/request", response_model=MobileAuthChallenge)
def request_mobile_auth(payload: MobileAuthRequest) -> MobileAuthChallenge:
    challenge = create_mobile_auth_challenge(payload.phone)
    if challenge is None:
        raise HTTPException(status_code=404, detail="등록된 근로자를 찾을 수 없습니다.")
    challenge_token, worker_name, site_name = challenge
    return MobileAuthChallenge(
        challenge_token=challenge_token,
        worker_name=worker_name,
        site_name=site_name,
        verification_hint=f"휴대폰 끝 4자리 {payload.phone[-4:]}",
    )


@router.post("/auth/verify", response_model=MobileAuthVerifyResponse)
def verify_mobile_auth(payload: MobileAuthVerifyRequest) -> MobileAuthVerifyResponse:
    token_payload = decode_access_token(payload.challenge_token)
    if token_payload.get("kind") != "mobile_challenge":
        raise HTTPException(status_code=401, detail="유효하지 않은 인증 요청입니다.")
    verified = verify_mobile_auth_challenge(token_payload["sub"], payload.verification_code)
    if verified is None:
        raise HTTPException(status_code=401, detail="인증번호가 일치하지 않습니다.")
    access_token, worker = verified
    return MobileAuthVerifyResponse(access_token=access_token, worker_id=worker.worker_id, worker_name=worker.worker_name)


@router.post("/auth/entry", response_model=MobileAuthVerifyResponse)
def verify_mobile_entry(payload: WorkerMobileEntryRequest) -> MobileAuthVerifyResponse:
    verified = verify_worker_mobile_entry(payload.entry_token)
    if verified is None:
        raise HTTPException(status_code=401, detail="유효하지 않거나 만료된 진입 링크입니다.")
    access_token, worker = verified
    return MobileAuthVerifyResponse(access_token=access_token, worker_id=worker.worker_id, worker_name=worker.worker_name)


@router.get("/me", response_model=MobileWorkerIdentity)
def get_mobile_identity(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> MobileWorkerIdentity:
    identity = get_mobile_me(worker.worker_id)
    if identity is None:
        raise HTTPException(status_code=404, detail="근로자 정보를 찾을 수 없습니다.")
    return identity


@router.get("/worker-view", response_model=MobileWorkerView)
def get_worker_view(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> MobileWorkerView:
    view = get_mobile_worker_view(worker.worker_id)
    if view is None:
        raise HTTPException(status_code=404, detail="모바일 뷰를 불러올 수 없습니다.")
    return view


@router.get("/today-brief", response_model=MobileTodayBrief)
def get_today_brief(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> MobileTodayBrief:
    brief = get_mobile_today_brief(worker.worker_id)
    if brief is None:
        raise HTTPException(status_code=404, detail="금일 브리프를 찾을 수 없습니다.")
    return brief


@router.get("/notices", response_model=list[MobileNotice])
def get_notices(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> list[MobileNotice]:
    return get_mobile_notices(worker.site_id, worker.worker_id)


@router.post("/check-in", response_model=MobileSignResponse)
def mobile_check_in(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> MobileSignResponse:
    brief = get_mobile_today_brief(worker.worker_id)
    if brief is not None and not brief.check_in_allowed:
        detail = brief.reasons_blocking[0] if brief.reasons_blocking else "출근 전 확인이 더 필요합니다."
        raise HTTPException(status_code=400, detail=detail)
    record = check_in_worker(worker.worker_id, "mobile")
    if record is None:
        raise HTTPException(status_code=404, detail="근로자 정보를 찾을 수 없습니다.")
    return MobileSignResponse(success=True, signed_at=record["checked_in_at"])


@router.post("/check-out", response_model=AttendanceRecord)
def mobile_check_out(worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)) -> AttendanceRecord:
    record = check_out_worker(worker.worker_id)
    if record is None:
        raise HTTPException(status_code=404, detail="현재 출근 중인 기록이 없습니다.")
    return AttendanceRecord(**record)


@router.post("/education-sign", response_model=MobileSignResponse)
def education_sign(
    payload: MobileSignRequest, worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)
) -> MobileSignResponse:
    return sign_education(
        worker.worker_id, payload.document_id, payload.signature_name, payload.signature_data_url, payload.note
    )


@router.post("/tbm-sign", response_model=MobileSignResponse)
def tbm_sign(
    payload: MobileSignRequest, worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)
) -> MobileSignResponse:
    return sign_tbm(worker.worker_id, payload.document_id, payload.signature_name, payload.signature_data_url, payload.note)


@router.post("/notice-acknowledgements", response_model=MobileSignResponse)
def acknowledge_notice(
    payload: MobileDocumentAcknowledgementRequest, worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)
) -> MobileSignResponse:
    return acknowledge_document(worker.worker_id, payload.document_id)


@router.post("/hazard-report", response_model=HazardReport)
def create_mobile_hazard_report(
    payload: HazardReportCreateRequest, worker: MobileWorkerIdentity = Depends(get_current_mobile_worker)
) -> HazardReport:
    report = create_hazard_report(worker.worker_id, payload.title, payload.description, payload.photo_urls)
    if report is None:
        raise HTTPException(status_code=404, detail="근로자 정보를 찾을 수 없습니다.")
    return report
