from fastapi import APIRouter, Depends, HTTPException

from app.ai_service import AIDisabledError, build_document_section_suggestions, generate_document_draft
from app.dependencies import get_current_user
from app.schemas import (
    DailySummaryRequest,
    DailySummaryResponse,
    DocumentAIDraftRequest,
    DocumentAIDraftResponse,
    DocumentSectionRequest,
    DocumentSectionSuggestion,
    DocumentType,
    RiskSuggestionRequest,
    RiskSuggestionResponse,
    TbmDraftRequest,
    TbmDraftResponse,
    User,
)

router = APIRouter(prefix="/api/ai", tags=["ai-assist"])


@router.post("/tbm-draft", response_model=TbmDraftResponse)
def create_tbm_draft(payload: TbmDraftRequest) -> TbmDraftResponse:
    try:
        draft = generate_document_draft(
            DocumentType.tbm,
            DocumentAIDraftRequest(
                site_id="",
                title=f"{payload.site_name} 일일안전교육 및 TBM 초안",
                summary=f"{payload.work_summary} 작업 전 안전 브리핑",
                payload={
                    "work_summary": payload.work_summary,
                    "workforce_count": payload.workforce_count,
                },
            ),
        )
        hazards = draft.payload.get("key_hazards") or []
        agenda = [f"오늘 작업: {draft.payload.get('work_summary') or payload.work_summary}"]
        agenda.append(f"투입 인원 {draft.payload.get('workforce_count') or payload.workforce_count}명 작업 전 PPE 확인")
        agenda.extend([str(item) for item in (hazards[:2] if isinstance(hazards, list) else [])])
        cautions = draft.payload.get("signature_targets") or draft.payload.get("education_notes") or []
        if isinstance(cautions, str):
            cautions = [cautions]
        return TbmDraftResponse(
            title=draft.title,
            agenda=[str(item) for item in agenda[:4]],
            cautions=[str(item) for item in cautions[:3]],
        )
    except Exception:
        return TbmDraftResponse(
            title=f"{payload.site_name} 일일안전교육 및 TBM 초안",
            agenda=[
                f"오늘 작업: {payload.work_summary}",
                f"투입 인원 {payload.workforce_count}명 작업 전 PPE 확인",
                "양중, 화기, 추락위험 구역 통제 및 신호수 배치 확인",
            ],
            cautions=[
                "작업 구간별 통로 적치 금지",
                "코어 타공 및 고소작업 시 접근 통제 유지",
                "작업 종료 전 잔재물 정리 및 위험요인 재점검",
            ],
        )


@router.post("/risk-items-suggest", response_model=RiskSuggestionResponse)
def suggest_risk_items(payload: RiskSuggestionRequest) -> RiskSuggestionResponse:
    return RiskSuggestionResponse(
        items=[
            f"{payload.location} 구간 {payload.trade} 작업 중 추락 및 낙하 위험",
            f"{payload.work_type} 수행 시 비산물 및 협착 위험",
            "작업 전 통로 확보, 보호구 착용, 위험구역 표지 설치 필요",
        ]
    )


@router.post("/daily-summary", response_model=DailySummaryResponse)
def summarize_daily_notes(payload: DailySummaryRequest) -> DailySummaryResponse:
    condensed = " / ".join(payload.previous_notes[:3]) if payload.previous_notes else "특이사항 없음"
    return DailySummaryResponse(summary=f"전일 주요 이슈 요약: {condensed}")


@router.post("/documents/{document_type}/draft", response_model=DocumentAIDraftResponse)
def create_document_ai_draft(
    document_type: DocumentType,
    payload: DocumentAIDraftRequest,
    current_user: User = Depends(get_current_user),
) -> DocumentAIDraftResponse:
    del current_user
    try:
        return generate_document_draft(document_type, payload)
    except AIDisabledError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/documents/{document_type}/sections", response_model=list[DocumentSectionSuggestion])
def create_document_section_suggestions(
    document_type: DocumentType,
    payload: DocumentSectionRequest,
    current_user: User = Depends(get_current_user),
) -> list[DocumentSectionSuggestion]:
    del current_user
    try:
        return build_document_section_suggestions(document_type, payload.source_document_id, payload.sections)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
