from __future__ import annotations

from io import BytesIO

from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas

from app.schemas import DocumentAcknowledgementRecord, DocumentSignatureRecord, SafetyDocument

_FONT_NAME = "HYSMyeongJo-Medium"
_ORGANIZATION_NAME = "대한안전산업연구원"
_STATUS_LABELS = {
    "draft": "작성중",
    "submitted": "제출됨",
    "approved": "승인",
    "rejected": "반려",
}


def _register_font() -> str:
    try:
        pdfmetrics.getFont(_FONT_NAME)
    except KeyError:
        pdfmetrics.registerFont(UnicodeCIDFont(_FONT_NAME))
    return _FONT_NAME


def _safe_text(value: object) -> str:
    if value is None:
        return "-"
    if isinstance(value, list):
        return ", ".join(str(item) for item in value if str(item).strip()) or "-"
    return str(value)


def _wrap_lines(value: str, width: int = 64) -> list[str]:
    normalized = value.replace("\r", "")
    chunks: list[str] = []
    for raw_line in normalized.split("\n"):
        line = raw_line.strip()
        if not line:
            chunks.append("")
            continue
        while len(line) > width:
            chunks.append(line[:width])
            line = line[width:]
        chunks.append(line)
    return chunks or ["-"]


def _draw_label_value_block(pdf: canvas.Canvas, x: int, y: int, label: str, value: object, width: int = 64) -> int:
    font_name = _register_font()
    pdf.setFont(font_name, 9)
    pdf.drawString(x, y, label)
    next_y = y - 14
    pdf.setFont(font_name, 10)
    for line in _wrap_lines(_safe_text(value), width):
        pdf.drawString(x + 8, next_y, line)
        next_y -= 14
    return next_y - 6


def _document_sections(document: SafetyDocument) -> list[tuple[str, object]]:
    payload = document.payload
    mapping: dict[str, list[tuple[str, object]]] = {
        "tbm": [
            ("작업개요", payload.get("work_summary")),
            ("작업구간", payload.get("work_zone")),
            ("투입인원", payload.get("workforce_count")),
            ("핵심위험", payload.get("key_hazards")),
            ("교육내용", payload.get("education_notes")),
            ("서명대상", payload.get("signature_targets")),
        ],
        "safety_education": [
            ("교육 구분", payload.get("education_category")),
            ("강사명", payload.get("instructor_name")),
            ("교육 내용", payload.get("education_content")),
            ("대상 협력사", payload.get("target_companies")),
        ],
        "hazard_notice": [
            ("위험구역", payload.get("work_zone")),
            ("위험요인", payload.get("hazard_factors")),
            ("조치사항", payload.get("action_items")),
            ("전달대상", payload.get("target_companies")),
        ],
        "work_instruction": [
            ("대상 공정", payload.get("process_name")),
            ("협력사명", payload.get("partner_company_name")),
            ("담당자", payload.get("supervisor_name")),
            ("전달일", payload.get("delivery_date")),
            ("지시 내용", payload.get("instruction_details")),
            ("확인 대상", payload.get("acknowledgement_targets")),
        ],
        "risk_assessment": [
            ("공종", payload.get("trade")),
            ("세부작업", payload.get("work_type")),
            ("작업위치", payload.get("work_area")),
            ("평가기간", payload.get("assessment_period")),
            ("위험요인 목록", payload.get("risk_items")),
            ("감소대책", payload.get("mitigation_measures")),
        ],
        "work_permit": [
            ("작업명", payload.get("work_name")),
            ("작업구역", payload.get("work_zone")),
            ("작업시간", payload.get("work_time")),
            ("위험작업 여부", "예" if payload.get("high_risk_work") else "아니오"),
            ("통제조치", payload.get("control_measures")),
            ("승인자", payload.get("approver_name")),
        ],
        "work_plan": [
            ("작업명", payload.get("work_name")),
            ("공종", payload.get("trade")),
            ("작업기간", payload.get("work_period")),
            ("투입인원", payload.get("workforce_count")),
            ("장비", payload.get("equipment")),
            ("위험요소", payload.get("hazards")),
            ("안전대책", payload.get("safety_measures")),
        ],
        "safety_work_log": [
            ("주요 업무", payload.get("main_tasks")),
            ("이슈 사항", payload.get("issue_notes")),
            ("조치 내용", payload.get("action_notes")),
            ("인계 사항", payload.get("handover_notes")),
        ],
        "safety_inspection_log": [
            ("점검 구역", payload.get("inspection_zone")),
            ("점검 항목", payload.get("checklist_items")),
            ("지적 사항", payload.get("issues_found")),
            ("조치 내용", payload.get("action_taken")),
            ("사진 URL", payload.get("photo_urls")),
        ],
        "patrol_inspection_log": [
            ("순회 구역", payload.get("patrol_zone")),
            ("지적 사항", payload.get("findings")),
            ("개선 조치", payload.get("improvement_actions")),
            ("후속 조치 필요", "예" if payload.get("follow_up_required") else "아니오"),
        ],
    }
    return mapping.get(document.document_type.value, [])


def _draw_tracking_block(
    pdf: canvas.Canvas,
    y: int,
    signatures: list[DocumentSignatureRecord],
    acknowledgements: list[DocumentAcknowledgementRecord],
) -> int:
    font_name = _register_font()
    tracking_lines: list[str] = []
    if signatures:
        tracking_lines.append("서명 현황")
        for item in signatures:
            status = "완료" if item.status == "signed" else "미완료"
            tracking_lines.append(f"- {item.worker_name} / {status} / {item.signed_at or '-'}")
    if acknowledgements:
        tracking_lines.append("확인 현황")
        for item in acknowledgements:
            status = "확인" if item.status == "acknowledged" else "미확인"
            tracking_lines.append(f"- {item.worker_name} / {status} / {item.acknowledged_at or '-'}")

    if not tracking_lines:
        return y

    pdf.setFont(font_name, 11)
    pdf.drawString(40, y, "확인 및 서명 현황")
    y -= 20
    pdf.setFont(font_name, 10)
    for line in tracking_lines:
        for wrapped in _wrap_lines(line, 72):
            pdf.drawString(48, y, wrapped)
            y -= 14
            if y < 70:
                pdf.showPage()
                pdf.setFont(font_name, 10)
                y = 780
    return y


def build_document_pdf_bytes(
    document: SafetyDocument,
    signatures: list[DocumentSignatureRecord],
    acknowledgements: list[DocumentAcknowledgementRecord],
    document_label: str,
) -> bytes:
    buffer = BytesIO()
    font_name = _register_font()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 48

    pdf.setTitle(document.title)
    pdf.setFont(font_name, 10)
    pdf.drawString(40, y, _ORGANIZATION_NAME)
    pdf.drawRightString(width - 40, y, "현장 안전관리 문서")
    y -= 20
    pdf.setFont(font_name, 18)
    pdf.drawString(40, y, document_label)
    y -= 28

    pdf.setFont(font_name, 15)
    pdf.drawString(40, y, document.title)
    y -= 26

    pdf.setFont(font_name, 10)
    pdf.drawString(40, y, f"작업일: {document.work_date}")
    pdf.drawString(220, y, f"협력사: {document.partner_company or '미선택'}")
    pdf.drawString(420, y, f"상태: {_STATUS_LABELS.get(document.status.value, document.status.value)}")
    y -= 18
    pdf.drawString(40, y, f"작성자: {document.author_name}")
    pdf.drawString(220, y, f"승인자: {document.approved_by or '-'}")
    y -= 28

    pdf.setLineWidth(0.6)
    pdf.line(40, y, width - 40, y)
    y -= 22

    y = _draw_label_value_block(pdf, 40, y, "관리 요약", document.summary, 72)
    for label, value in _document_sections(document):
        if y < 90:
            pdf.showPage()
            pdf.setFont(font_name, 10)
            y = 800
        y = _draw_label_value_block(pdf, 40, y, label, value, 72)

    if y < 140:
        pdf.showPage()
        y = 800
    y = _draw_tracking_block(pdf, y - 12, signatures, acknowledgements)

    pdf.showPage()
    pdf.save()
    return buffer.getvalue()
