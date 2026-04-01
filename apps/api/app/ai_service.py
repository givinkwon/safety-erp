from __future__ import annotations

import json
from copy import deepcopy
from typing import Any
from urllib import error, parse, request

from app.config import settings
from app.repository import get_document_by_id, list_document_history
from app.schemas import (
    DocumentAIDraftRequest,
    DocumentAIDraftResponse,
    DocumentHistoryItem,
    DocumentSectionSuggestion,
    DocumentType,
)

SUPPORTED_DOCUMENT_TYPES = {
    DocumentType.tbm,
    DocumentType.safety_education,
    DocumentType.hazard_notice,
    DocumentType.work_instruction,
    DocumentType.risk_assessment,
    DocumentType.work_permit,
}

DOCUMENT_SECTION_FIELDS: dict[DocumentType, dict[str, list[str]]] = {
    DocumentType.tbm: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "작업 개요": ["work_summary", "work_zone", "workforce_count"],
        "위험요인 및 교육": ["key_hazards", "education_notes", "signature_targets"],
    },
    DocumentType.safety_education: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "교육 개요": ["education_category", "instructor_name"],
        "교육 내용 및 대상": ["education_content", "target_companies"],
    },
    DocumentType.hazard_notice: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "위험 공지 내용": ["work_zone", "hazard_factors", "action_items"],
        "전달 대상": ["target_companies"],
    },
    DocumentType.work_instruction: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "작업 지시 개요": ["process_name", "partner_company_name", "supervisor_name", "delivery_date"],
        "지시 내용 및 확인 대상": ["instruction_details", "acknowledgement_targets"],
    },
    DocumentType.risk_assessment: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "평가 대상": ["trade", "work_type", "work_area", "assessment_period"],
        "위험성평가 항목": ["risk_items", "mitigation_measures"],
    },
    DocumentType.work_permit: {
        "기본 정보": ["title", "summary", "partner_company_id"],
        "허가 대상 작업": ["work_name", "work_zone", "work_time", "high_risk_work"],
        "통제 조치 및 승인": ["control_measures", "approver_name"],
    },
}

DOCUMENT_DEFAULTS: dict[DocumentType, dict[str, Any]] = {
    DocumentType.tbm: {
        "title": "일일안전교육 및 TBM",
        "summary": "당일 작업 위험요인과 안전교육 내용을 정리합니다.",
        "payload": {
            "work_summary": "",
            "work_zone": "",
            "workforce_count": 1,
            "key_hazards": [],
            "education_notes": "",
            "signature_targets": [],
        },
    },
    DocumentType.safety_education: {
        "title": "안전교육 서류",
        "summary": "교육 내용과 대상 협력사를 정리합니다.",
        "payload": {
            "education_category": "",
            "instructor_name": "",
            "education_content": "",
            "target_companies": [],
        },
    },
    DocumentType.hazard_notice: {
        "title": "유해·위험 공지",
        "summary": "금일 위험요인과 조치사항을 전달합니다.",
        "payload": {
            "work_zone": "",
            "hazard_factors": [],
            "action_items": [],
            "target_companies": [],
        },
    },
    DocumentType.work_instruction: {
        "title": "작업지시서",
        "summary": "공정별 작업지시와 확인 대상을 전달합니다.",
        "payload": {
            "process_name": "",
            "partner_company_name": "",
            "supervisor_name": "",
            "delivery_date": "",
            "instruction_details": "",
            "acknowledgement_targets": [],
        },
    },
    DocumentType.risk_assessment: {
        "title": "위험성평가",
        "summary": "공종별 위험요인과 감소대책을 정리합니다.",
        "payload": {
            "trade": "",
            "work_type": "",
            "work_area": "",
            "assessment_period": "",
            "risk_items": [],
            "mitigation_measures": [],
        },
    },
    DocumentType.work_permit: {
        "title": "작업허가서",
        "summary": "작업허가 조건과 통제조치를 기록합니다.",
        "payload": {
            "work_name": "",
            "work_zone": "",
            "work_time": "",
            "high_risk_work": False,
            "control_measures": [],
            "approver_name": "",
        },
    },
}


class AIDisabledError(RuntimeError):
    pass


def is_ai_enabled() -> bool:
    return bool(settings.gemini_api_key)


def _normalize_document_type(document_type: DocumentType) -> DocumentType:
    if document_type not in SUPPORTED_DOCUMENT_TYPES:
        raise ValueError("지원하지 않는 문서 유형입니다.")
    return document_type


def _source_documents(payload: DocumentAIDraftRequest, document_type: DocumentType) -> list[DocumentHistoryItem]:
    history = list_document_history(
        document_type=document_type,
        site_id=payload.site_id,
        partner_company_id=payload.partner_company_id,
        source_document_id=payload.source_document_id,
        limit=6,
    )
    if payload.source_document_id and not any(item.id == payload.source_document_id for item in history):
        source = get_document_by_id(payload.source_document_id)
        if source:
            history = [
                DocumentHistoryItem(
                    id=source.id,
                    title=source.title,
                    document_type=source.document_type,
                    site_id=source.site_id,
                    site_name=None,
                    partner_company_id=source.partner_company_id,
                    partner_company=source.partner_company,
                    status=source.status,
                    work_date=source.work_date,
                    summary=source.summary,
                    payload=source.payload,
                    payload_preview={key: source.payload[key] for key in list(source.payload)[:4]},
                    created_at=source.created_at,
                    updated_at=source.updated_at,
                )
            ] + history
    return history[:6]


def get_document_sections(document_type: DocumentType) -> dict[str, list[str]]:
    return DOCUMENT_SECTION_FIELDS[_normalize_document_type(document_type)]


def _merge_dict(target: dict[str, Any], source: dict[str, Any]) -> dict[str, Any]:
    for key, value in source.items():
        if value is None:
            continue
        if isinstance(value, str) and not value.strip():
            continue
        if isinstance(value, list) and not value:
            continue
        target[key] = value
    return target


def _fallback_document_draft(document_type: DocumentType, payload: DocumentAIDraftRequest) -> DocumentAIDraftResponse:
    document_type = _normalize_document_type(document_type)
    history = _source_documents(payload, document_type)
    defaults = deepcopy(DOCUMENT_DEFAULTS[document_type])
    source = history[0] if history else None

    title = payload.title or (source.title if source else defaults["title"])
    summary = payload.summary or (source.summary if source else defaults["summary"])
    generated_payload = deepcopy(defaults["payload"])
    if source:
        _merge_dict(generated_payload, source.payload)
    _merge_dict(generated_payload, payload.payload)

    if document_type == DocumentType.tbm and payload.work_date:
        title = title or "일일안전교육 및 TBM"
        summary = summary or f"{payload.work_date} 작업 전 안전 브리핑"
    if document_type == DocumentType.work_instruction and payload.work_date and not generated_payload.get("delivery_date"):
        generated_payload["delivery_date"] = payload.work_date.isoformat()

    note = "최근 문서와 현재 입력값 기준으로 초안을 구성했습니다."
    if source:
        note = f"최근 문서 '{source.title}' 기준으로 초안을 구성했습니다."

    return DocumentAIDraftResponse(
        title=title,
        summary=summary,
        payload=generated_payload,
        source_documents=history[:3],
        generation_note=note,
    )


def _gemini_request(prompt: str) -> dict[str, Any]:
    if not settings.gemini_api_key:
        raise AIDisabledError("GEMINI_API_KEY가 설정되지 않았습니다.")

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{parse.quote(settings.gemini_model)}:generateContent?key={parse.quote(settings.gemini_api_key)}"
    )
    request_body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.3,
            "responseMimeType": "application/json",
        },
    }
    req = request.Request(
        url,
        data=json.dumps(request_body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with request.urlopen(req, timeout=30) as response:
        payload = json.loads(response.read().decode("utf-8"))

    candidate = (((payload.get("candidates") or [{}])[0]).get("content") or {}).get("parts") or [{}]
    text = candidate[0].get("text", "").strip()
    if not text:
        raise RuntimeError("Gemini 응답이 비어 있습니다.")
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
    return json.loads(text)


def _build_prompt(document_type: DocumentType, payload: DocumentAIDraftRequest, history: list[DocumentHistoryItem]) -> str:
    defaults = DOCUMENT_DEFAULTS[document_type]
    history_payload = [
        {
            "id": item.id,
            "title": item.title,
            "work_date": item.work_date.isoformat(),
            "partner_company": item.partner_company,
            "summary": item.summary,
            "payload_preview": item.payload_preview,
        }
        for item in history[:5]
    ]
    return (
        "당신은 건설 현장 안전관리 문서를 작성하는 한국어 보조 시스템입니다.\n"
        "반드시 JSON 객체만 반환하세요.\n"
        "출력 형식:\n"
        "{\n"
        '  "title": "문서 제목",\n'
        '  "summary": "관리 요약",\n'
        '  "payload": { ... 문서 payload 구조 ... },\n'
        '  "generation_note": "어떤 근거로 초안을 만들었는지 한 문장"\n'
        "}\n"
        f"문서 유형: {document_type.value}\n"
        f"기본 payload 구조: {json.dumps(defaults['payload'], ensure_ascii=False)}\n"
        f"현재 입력값: {json.dumps(payload.model_dump(mode='json'), ensure_ascii=False)}\n"
        f"최근 참고 문서: {json.dumps(history_payload, ensure_ascii=False)}\n"
        "규칙:\n"
        "- 한국어로 작성합니다.\n"
        "- 현재 입력값이 비어 있지 않으면 우선 반영합니다.\n"
        "- 최근 문서의 표현을 참고하되 날짜와 상황은 현재 입력값 기준으로 정리합니다.\n"
        "- payload는 문서 유형에 맞는 키만 채웁니다.\n"
        "- 목록형 항목은 배열로 반환합니다.\n"
        "- 추상적인 홍보 문구를 쓰지 말고 현장 실무 문서 톤으로 작성합니다.\n"
    )


def generate_document_draft(document_type: DocumentType, payload: DocumentAIDraftRequest) -> DocumentAIDraftResponse:
    document_type = _normalize_document_type(document_type)
    history = _source_documents(payload, document_type)

    if not is_ai_enabled():
        raise AIDisabledError("AI 작성 보조를 사용하려면 GEMINI_API_KEY 설정이 필요합니다.")

    try:
        generated = _gemini_request(_build_prompt(document_type, payload, history))
        return DocumentAIDraftResponse(
            title=str(generated.get("title") or payload.title or DOCUMENT_DEFAULTS[document_type]["title"]),
            summary=str(generated.get("summary") or payload.summary or DOCUMENT_DEFAULTS[document_type]["summary"]),
            payload=generated.get("payload") or deepcopy(DOCUMENT_DEFAULTS[document_type]["payload"]),
            source_documents=history[:3],
            generation_note=str(generated.get("generation_note") or "최근 문서와 현재 입력값 기준으로 초안을 생성했습니다."),
        )
    except (error.HTTPError, error.URLError, TimeoutError, RuntimeError, ValueError, json.JSONDecodeError):
        fallback = _fallback_document_draft(document_type, payload)
        return fallback.model_copy(
            update={"generation_note": "Gemini 응답에 실패해 최근 문서 기준 초안으로 대체했습니다."}
        )


def build_document_section_suggestions(
    document_type: DocumentType, source_document_id: str, sections: list[str]
) -> list[DocumentSectionSuggestion]:
    document_type = _normalize_document_type(document_type)
    source_document = get_document_by_id(source_document_id)
    if source_document is None or source_document.document_type != document_type:
        raise ValueError("기준 문서를 찾을 수 없습니다.")

    section_fields = DOCUMENT_SECTION_FIELDS[document_type]
    suggestions: list[DocumentSectionSuggestion] = []

    for section in sections:
        if section not in section_fields:
            continue
        values: dict[str, Any] = {}
        for field_name in section_fields[section]:
            if field_name == "title":
                values["title"] = source_document.title
                continue
            if field_name == "summary":
                values["summary"] = source_document.summary
                continue
            if field_name == "partner_company_id":
                values["partner_company_id"] = source_document.partner_company_id
                continue
            values[field_name] = source_document.payload.get(field_name)
        suggestions.append(
            DocumentSectionSuggestion(
                section=section,
                field_names=section_fields[section],
                values=values,
                source_document_id=source_document_id,
            )
        )

    return suggestions
