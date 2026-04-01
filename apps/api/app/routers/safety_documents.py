from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from app.dependencies import get_current_user
from app.pdf import build_document_pdf_bytes
from app.repository import (
    build_document_delivery_summary,
    create_document,
    get_document_by_id,
    issue_document_signature_sessions,
    list_document_history,
    list_document_board_items,
    list_document_acknowledgement_records,
    list_document_signature_records,
    list_documents,
    send_document_signature_sms,
    send_document_signature_sms_bulk,
    update_document,
)
from app.schemas import (
    ChecklistDocumentCreateRequest,
    DocumentBoardItem,
    DeliverySummaryResponse,
    DocumentAcknowledgementRecord,
    DocumentHistoryItem,
    DocumentSignatureRecord,
    DocumentStatus,
    DocumentType,
    DocumentUpdateRequest,
    HazardNoticeDocumentCreateRequest,
    MessageLog,
    PatrolInspectionLogDocumentCreateRequest,
    RiskAssessmentDocumentCreateRequest,
    SafetyDocument,
    SafetyEducationDocumentCreateRequest,
    SafetyInspectionLogDocumentCreateRequest,
    SafetyWorkLogDocumentCreateRequest,
    TbmDocumentCreateRequest,
    User,
    WorkerMobileSession,
    WorkInstructionDocumentCreateRequest,
    WorkPlanDocumentCreateRequest,
    WorkPermitDocumentCreateRequest,
)

router = APIRouter(prefix="/api/safety-documents", tags=["safety-documents"], dependencies=[Depends(get_current_user)])

DOCUMENT_LABELS = {
    DocumentType.tbm: "TBM 및 일일안전교육",
    DocumentType.safety_education: "안전교육 서류",
    DocumentType.hazard_notice: "유해·위험 공지",
    DocumentType.work_instruction: "작업지시서",
    DocumentType.risk_assessment: "위험성평가",
    DocumentType.work_permit: "작업허가서",
    DocumentType.work_plan: "작업계획서",
    DocumentType.safety_work_log: "안전 업무일지",
    DocumentType.safety_inspection_log: "안전 점검일지",
    DocumentType.patrol_inspection_log: "순회 점검일지",
}


@router.get("", response_model=list[SafetyDocument])
def get_documents(
    type: DocumentType | None = Query(default=None),
    status: DocumentStatus | None = Query(default=None),
    site_id: str | None = Query(default=None),
) -> list[SafetyDocument]:
    return list_documents(document_type=type, status=status, site_id=site_id)


@router.get("/board", response_model=list[DocumentBoardItem])
def get_document_board(
    type: DocumentType = Query(...),
    status: DocumentStatus | None = Query(default=None),
    site_id: str | None = Query(default=None),
    delivery_status: str | None = Query(default=None),
    approval_status: DocumentStatus | None = Query(default=None),
    partner_company: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    q: str | None = Query(default=None),
    education_category: str | None = Query(default=None),
) -> list[DocumentBoardItem]:
    parsed_date_from = None if not date_from else date.fromisoformat(date_from)
    parsed_date_to = None if not date_to else date.fromisoformat(date_to)
    return list_document_board_items(
        document_type=type,
        status=status,
        site_id=site_id,
        delivery_status=delivery_status,
        approval_status=approval_status,
        partner_company=partner_company,
        date_from=parsed_date_from,
        date_to=parsed_date_to,
        q=q,
        education_category=education_category,
    )


@router.get("/history", response_model=list[DocumentHistoryItem])
def get_document_history(
    type: DocumentType = Query(...),
    site_id: str | None = Query(default=None),
    partner_company_id: str | None = Query(default=None),
    source_document_id: str | None = Query(default=None),
    limit: int = Query(default=8, ge=1, le=20),
) -> list[DocumentHistoryItem]:
    return list_document_history(
        document_type=type,
        site_id=site_id,
        partner_company_id=partner_company_id,
        source_document_id=source_document_id,
        limit=limit,
    )


@router.get("/{document_id}", response_model=SafetyDocument)
def get_document(document_id: str) -> SafetyDocument:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("/{document_id}/pdf")
def get_document_pdf(document_id: str) -> Response:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if document.document_type not in DOCUMENT_LABELS:
        raise HTTPException(status_code=400, detail="PDF export not supported for this document type")

    signatures = (
        list_document_signature_records(document_id)
        if document.document_type in {DocumentType.tbm, DocumentType.safety_education}
        else []
    )
    acknowledgements = (
        list_document_acknowledgement_records(document_id)
        if document.document_type in {DocumentType.hazard_notice, DocumentType.work_instruction}
        else []
    )
    pdf_bytes = build_document_pdf_bytes(document, signatures, acknowledgements, DOCUMENT_LABELS[document.document_type])
    filename = f"{document.document_type.value}-{document.id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/tbm", response_model=SafetyDocument)
def create_tbm_document(payload: TbmDocumentCreateRequest, current_user: User = Depends(get_current_user)) -> SafetyDocument:
    return create_document(DocumentType.tbm, payload.model_dump(mode="json"), current_user)


@router.post("/risk-assessments", response_model=SafetyDocument)
def create_risk_assessment_document(
    payload: RiskAssessmentDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.risk_assessment, payload.model_dump(mode="json"), current_user)


@router.post("/work-permits", response_model=SafetyDocument)
def create_work_permit_document(
    payload: WorkPermitDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.work_permit, payload.model_dump(mode="json"), current_user)


@router.post("/hazard-notices", response_model=SafetyDocument)
def create_hazard_notice_document(
    payload: HazardNoticeDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.hazard_notice, payload.model_dump(mode="json"), current_user)


@router.post("/safety-educations", response_model=SafetyDocument)
def create_safety_education_document(
    payload: SafetyEducationDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.safety_education, payload.model_dump(mode="json"), current_user)


@router.post("/safety-work-logs", response_model=SafetyDocument)
def create_safety_work_log_document(
    payload: SafetyWorkLogDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.safety_work_log, payload.model_dump(mode="json"), current_user)


@router.post("/safety-inspection-logs", response_model=SafetyDocument)
def create_safety_inspection_log_document(
    payload: SafetyInspectionLogDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.safety_inspection_log, payload.model_dump(mode="json"), current_user)


@router.post("/patrol-inspection-logs", response_model=SafetyDocument)
def create_patrol_inspection_log_document(
    payload: PatrolInspectionLogDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.patrol_inspection_log, payload.model_dump(mode="json"), current_user)


@router.post("/work-plans", response_model=SafetyDocument)
def create_work_plan_document(
    payload: WorkPlanDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.work_plan, payload.model_dump(mode="json"), current_user)


@router.post("/work-instructions", response_model=SafetyDocument)
def create_work_instruction_document(
    payload: WorkInstructionDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.work_instruction, payload.model_dump(mode="json"), current_user)


@router.post("/checklists", response_model=SafetyDocument)
def create_checklist_document(
    payload: ChecklistDocumentCreateRequest, current_user: User = Depends(get_current_user)
) -> SafetyDocument:
    return create_document(DocumentType.checklist, payload.model_dump(mode="json"), current_user)


@router.patch("/{document_id}", response_model=SafetyDocument)
def patch_document(document_id: str, payload: DocumentUpdateRequest) -> SafetyDocument:
    document = update_document(document_id, payload.model_dump(mode="json", exclude_unset=True))
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("/{document_id}/signatures", response_model=list[DocumentSignatureRecord])
def get_document_signatures(document_id: str) -> list[DocumentSignatureRecord]:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return list_document_signature_records(document_id)


@router.get("/{document_id}/acknowledgements", response_model=list[DocumentAcknowledgementRecord])
def get_document_acknowledgements(document_id: str) -> list[DocumentAcknowledgementRecord]:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return list_document_acknowledgement_records(document_id)


@router.get("/{document_id}/delivery-summary", response_model=DeliverySummaryResponse)
def get_document_delivery_summary(document_id: str) -> DeliverySummaryResponse:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return build_document_delivery_summary(document_id)


@router.post("/{document_id}/signatures/issue", response_model=list[WorkerMobileSession])
def issue_document_signatures(document_id: str) -> list[WorkerMobileSession]:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return issue_document_signature_sessions(document_id)


@router.post("/{document_id}/signatures/send", response_model=list[MessageLog])
def send_document_signatures(document_id: str) -> list[MessageLog]:
    document = get_document_by_id(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return send_document_signature_sms_bulk(document_id)


@router.post("/{document_id}/signatures/{worker_id}/send", response_model=MessageLog)
def send_single_document_signature(document_id: str, worker_id: str) -> MessageLog:
    message_log = send_document_signature_sms(document_id, worker_id)
    if message_log is None:
        raise HTTPException(status_code=404, detail="Worker or document not found")
    return message_log
