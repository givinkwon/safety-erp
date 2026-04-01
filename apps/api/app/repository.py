from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
from uuid import uuid4

from app.config import settings
from app.db import mongo
from app.schemas import (
    Announcement,
    ApprovalRequest,
    AttendanceRecord,
    BaseDocumentSummaryResponse,
    BaseDocumentRecord,
    ChecklistExecutionItem,
    ChecklistExecutionRecord,
    ChecklistTemplateRecord,
    CommonTaskEntry,
    DashboardResponse,
    DashboardStats,
    DashboardTask,
    DocumentBoardItem,
    DocumentAcknowledgementRecord,
    DocumentHistoryItem,
    DeliverySummaryResponse,
    DocumentSignatureRecord,
    DocumentStatus,
    DocumentType,
    HazardReport,
    MessageLog,
    MobileNotice,
    MobileDocumentAcknowledgementRequest,
    MobilePendingItem,
    MobileSignResponse,
    MobileTodayBrief,
    MobileWorkerIdentity,
    MobileWorkerView,
    PartnerCompany,
    PPEIssueRecord,
    SafetyDocument,
    SafetyBudgetSummaryResponse,
    SafetyBudgetItem,
    Site,
    SpecialPermissionRecord,
    StatisticsGradeResponse,
    User,
    WorkerActivityEntry,
    WorkerActivityResponse,
    WorkJournalEntry,
    WorkerMobileSession,
    WorkerProfile,
)
from app.security import create_mobile_access_token, create_mobile_challenge_token, hash_password
from app.sms import send_sms
from app.storage import save_signature_data_url


def _now() -> datetime:
    return datetime.now(LOCAL_TZ)


def _today() -> str:
    return _now().date().isoformat()


SEED_COMPANY_ID = "company-hd"
SEED_SITE_ID = "site-travelodge"
SEED_ADMIN_ID = "user-admin"
SEED_TBM_DOCUMENT_ID = "tbm-20260331"
SEED_EDUCATION_DOCUMENT_ID = "edu-20260331"
SEED_NOTICE_DOCUMENT_ID = "notice-20260331"
SEED_WORK_INSTRUCTION_DOCUMENT_ID = "instruction-20260401"
LOCAL_TZ = ZoneInfo("Asia/Seoul")
SEED_PARTNER_NAMES = {
    "partner-ac": "한결건축",
    "partner-elec": "세명전기",
    "partner-metal": "대영금속",
    "partner-wj": "한길설비",
}


def _seed_documents() -> list[dict]:
    now = _now()
    today = _today()
    return [
        {
            "id": SEED_TBM_DOCUMENT_ID,
            "site_id": SEED_SITE_ID,
            "document_type": "tbm",
            "title": "일일안전교육 및 TBM",
            "status": "approved",
            "author_id": SEED_ADMIN_ID,
            "author_name": "신지운",
            "approved_by": "이윤범",
            "partner_company_id": "partner-ac",
            "partner_company": SEED_PARTNER_NAMES["partner-ac"],
            "work_date": today,
            "summary": "층별 공종 브리핑, 화기감시, 통로 확보, 추락위험 구역 통제",
            "payload": {
                "work_summary": "사무공간 및 복도 설비 작업",
                "work_zone": "14층 사무공간, 11층 복도",
                "workforce_count": 26,
                "key_hazards": ["추락", "낙하물", "화기 작업"],
                "education_notes": "PPE 확인, 통로 적치 금지, 신호수 배치",
                "signature_targets": [SEED_PARTNER_NAMES["partner-ac"], SEED_PARTNER_NAMES["partner-elec"], SEED_PARTNER_NAMES["partner-wj"]],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": now,
        },
        {
            "id": "risk-26-031",
            "site_id": SEED_SITE_ID,
            "document_type": "risk_assessment",
            "title": "상시 위험성평가 - 전기",
            "status": "submitted",
            "author_id": SEED_ADMIN_ID,
            "author_name": "김재민",
            "approved_by": None,
            "partner_company_id": "partner-elec",
            "partner_company": SEED_PARTNER_NAMES["partner-elec"],
            "work_date": today,
            "summary": "복도 배관, 코어 타공, 가설전기 작업 위험요인 평가",
            "payload": {
                "trade": "전기",
                "work_type": "복도 배관 및 가설전기",
                "work_area": "11층 복도, 지하 5층",
                "assessment_period": f"{today} ~ {today}",
                "risk_items": ["코어 타공 중 분진 비산", "가설전기 접촉 위험"],
                "mitigation_measures": ["방진구역 통제", "절연장갑 및 차단기 점검"],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": None,
        },
        {
            "id": "permit-26-011",
            "site_id": SEED_SITE_ID,
            "document_type": "work_permit",
            "title": "작업허가서 - 구조보강공사",
            "status": "submitted",
            "author_id": SEED_ADMIN_ID,
            "author_name": "박해선",
            "approved_by": None,
            "partner_company_id": "partner-metal",
            "partner_company": SEED_PARTNER_NAMES["partner-metal"],
            "work_date": today,
            "summary": "고소작업, 자재 양중, 통로 통제 계획 포함",
            "payload": {
                "work_name": "구조보강공사",
                "work_zone": "10층, 11층",
                "work_time": "08:00-17:00",
                "high_risk_work": True,
                "control_measures": ["양중구역 바리케이드", "고소작업대 점검", "화기감시자 배치"],
                "approver_name": "이윤범",
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": None,
        },
        {
            "id": SEED_EDUCATION_DOCUMENT_ID,
            "site_id": SEED_SITE_ID,
            "document_type": "safety_education",
            "title": "신규 위험성 전파 교육",
            "status": "approved",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": "이윤범",
            "partner_company_id": None,
            "partner_company": None,
            "work_date": today,
            "summary": "금일 위험성 전파 및 안전수칙 교육",
            "payload": {
                "education_category": "위험성 전파교육",
                "education_content": "코어 타공 구간 통제, PPE 착용, 통로 적치 금지",
                "instructor_name": "이윤범",
                "target_companies": [SEED_PARTNER_NAMES["partner-wj"], SEED_PARTNER_NAMES["partner-elec"], SEED_PARTNER_NAMES["partner-ac"]],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": now,
        },
        {
            "id": SEED_NOTICE_DOCUMENT_ID,
            "site_id": SEED_SITE_ID,
            "document_type": "hazard_notice",
            "title": "유해·위험 공지 - 코어 타공 구간",
            "status": "approved",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": "이윤범",
            "partner_company_id": None,
            "partner_company": None,
            "work_date": today,
            "summary": "11층 복도 코어 타공 구간 통제 및 분진 비산 주의",
            "payload": {
                "work_zone": "11층 복도, 코어 주변",
                "hazard_factors": ["분진 비산", "통행 간섭", "소음"],
                "action_items": ["바리케이드 설치", "방진마스크 착용", "우회 동선 사용"],
                "target_companies": [SEED_PARTNER_NAMES["partner-wj"], SEED_PARTNER_NAMES["partner-elec"]],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": now,
        },
        {
            "id": SEED_WORK_INSTRUCTION_DOCUMENT_ID,
            "site_id": SEED_SITE_ID,
            "document_type": "work_instruction",
            "title": "작업지시서 - 복도 설비 마감",
            "status": "approved",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": "이윤범",
            "partner_company_id": "partner-wj",
            "partner_company": SEED_PARTNER_NAMES["partner-wj"],
            "work_date": today,
            "summary": "11층 복도 배관 마감과 사무공간 설비 점검 순서 및 통제사항 전달",
            "payload": {
                "instruction_details": "오전에는 11층 복도 배관 마감, 오후에는 사무공간 설비 점검 순으로 진행합니다. 통로 적치 금지와 코어 주변 통제를 유지합니다.",
                "process_name": "복도 설비 마감",
                "partner_company_name": SEED_PARTNER_NAMES["partner-wj"],
                "supervisor_name": "이윤범",
                "delivery_date": today,
                "acknowledgement_targets": [SEED_PARTNER_NAMES["partner-wj"], SEED_PARTNER_NAMES["partner-elec"]],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": now,
        },
        {
            "id": "work-log-20260331",
            "site_id": SEED_SITE_ID,
            "document_type": "safety_work_log",
            "title": "안전 업무 일지",
            "status": "draft",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": None,
            "partner_company_id": None,
            "partner_company": None,
            "work_date": today,
            "summary": "특별교육, 통로 관리, 위험신고 확인",
            "payload": {
                "main_tasks": "금일 특별교육 실시, 출입자 확인, 주요 공정 순회",
                "issue_notes": "복도 적치물과 코어 주변 분진 관리 필요",
                "action_notes": "협력사 공지 재전파 및 적치물 이동 조치",
                "handover_notes": "야간 작업 전 화기작업 허가 여부 재확인",
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": None,
            "approved_at": None,
        },
        {
            "id": "inspection-20260331",
            "site_id": SEED_SITE_ID,
            "document_type": "safety_inspection_log",
            "title": "안전 점검 일지",
            "status": "draft",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": None,
            "partner_company_id": None,
            "partner_company": None,
            "work_date": today,
            "summary": "통로, 보호구, 적치 상태 점검",
            "payload": {
                "inspection_zone": "11층 복도 및 사무공간",
                "checklist_items": ["통로 확보", "PPE 착용", "적치물 관리"],
                "issues_found": ["일부 자재 임시 적치", "방진막 일부 훼손"],
                "action_taken": "즉시 이동 지시 및 방진막 교체 요청",
                "photo_urls": [],
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": None,
            "approved_at": None,
        },
        {
            "id": "patrol-20260331",
            "site_id": SEED_SITE_ID,
            "document_type": "patrol_inspection_log",
            "title": "순회 점검 일지",
            "status": "draft",
            "author_id": SEED_ADMIN_ID,
            "author_name": "이윤범",
            "approved_by": None,
            "partner_company_id": None,
            "partner_company": None,
            "work_date": today,
            "summary": "오전/오후 순회 지적사항 정리",
            "payload": {
                "patrol_zone": "10층~14층",
                "findings": ["11층 통로 적치물", "14층 코어 주변 낙하물 방지 미흡"],
                "improvement_actions": ["적치물 이동", "낙하물 방지망 즉시 보강"],
                "follow_up_required": True,
            },
            "created_at": now,
            "updated_at": now,
            "submitted_at": now,
            "approved_at": now,
        },
    ]


def _upsert_seed_document(collection, payload: dict) -> None:
    existing = collection.find_one({"id": payload["id"]})
    if existing is None:
        collection.insert_one(payload)
        return

    updates: dict[str, object] = {}
    if existing.get("site_id") != payload["site_id"]:
        updates["site_id"] = payload["site_id"]
    if existing.get("work_date") != payload["work_date"]:
        updates["work_date"] = payload["work_date"]
    if existing.get("document_type") != payload["document_type"]:
        updates["document_type"] = payload["document_type"]
    if existing.get("title") != payload["title"]:
        updates["title"] = payload["title"]
    if existing.get("status") != payload["status"]:
        updates["status"] = payload["status"]
    if existing.get("summary") != payload["summary"]:
        updates["summary"] = payload["summary"]
    if existing.get("partner_company") != payload["partner_company"]:
        updates["partner_company"] = payload["partner_company"]
    if existing.get("partner_company_id") != payload["partner_company_id"]:
        updates["partner_company_id"] = payload["partner_company_id"]
    if existing.get("payload") != payload["payload"]:
        updates["payload"] = payload["payload"]
    if existing.get("author_name") != payload["author_name"]:
        updates["author_name"] = payload["author_name"]
    if existing.get("approved_by") != payload["approved_by"]:
        updates["approved_by"] = payload["approved_by"]
    if updates:
        updates["updated_at"] = _now()
        collection.update_one({"id": payload["id"]}, {"$set": updates})


def seed_database() -> None:
    companies = mongo.get_collection("companies")
    sites = mongo.get_collection("sites")
    users = mongo.get_collection("users")
    partners = mongo.get_collection("partner_companies")
    workers = mongo.get_collection("workers")
    documents = mongo.get_collection("documents")
    approvals = mongo.get_collection("approvals")
    announcements = mongo.get_collection("announcements")
    attendance_records = mongo.get_collection("attendance_records")
    education_records = mongo.get_collection("education_records")
    tbm_signatures = mongo.get_collection("tbm_signatures")
    hazard_reports = mongo.get_collection("hazard_reports")
    mobile_sessions = mongo.get_collection("worker_mobile_sessions")
    message_logs = mongo.get_collection("message_logs")
    acknowledgements = mongo.get_collection("document_acknowledgements")
    ppe_issues = mongo.get_collection("ppe_issues")
    special_permissions = mongo.get_collection("special_permissions")
    work_journals = mongo.get_collection("work_journals")
    common_tasks = mongo.get_collection("common_tasks")
    checklist_templates = mongo.get_collection("checklist_templates")
    checklist_executions = mongo.get_collection("checklist_executions")
    safety_budget = mongo.get_collection("safety_budget")
    base_documents = mongo.get_collection("base_documents")

    if companies.count_documents({}) == 0:
        companies.insert_one({"id": SEED_COMPANY_ID, "name": "대한안전산업연구원"})
    companies.update_one({"id": SEED_COMPANY_ID}, {"$set": {"name": "대한안전산업연구원"}})

    if sites.count_documents({}) == 0:
        sites.insert_one(
            {
                "id": SEED_SITE_ID,
                "company_id": SEED_COMPANY_ID,
                "name": "도심 업무시설 리모델링 공사",
                "location": "서울 강남구 테헤란로",
                "status": "active",
            }
        )
    sites.update_one(
        {"id": SEED_SITE_ID},
        {"$set": {"company_id": SEED_COMPANY_ID, "name": "도심 업무시설 리모델링 공사", "location": "서울 강남구 테헤란로", "status": "active"}},
    )

    if users.count_documents({}) == 0:
        users.insert_one(
            {
                "id": SEED_ADMIN_ID,
                "name": "이윤범",
                "email": "admin@si-safer.local",
                "password_hash": hash_password("Safer!2026"),
                "role": "super_admin",
                "company_id": SEED_COMPANY_ID,
                "site_ids": [SEED_SITE_ID],
            }
        )

    if partners.count_documents({}) == 0:
        partners.insert_many(
            [
                {"id": "partner-ac", "site_id": SEED_SITE_ID, "name": SEED_PARTNER_NAMES["partner-ac"]},
                {"id": "partner-elec", "site_id": SEED_SITE_ID, "name": SEED_PARTNER_NAMES["partner-elec"]},
                {"id": "partner-metal", "site_id": SEED_SITE_ID, "name": SEED_PARTNER_NAMES["partner-metal"]},
                {"id": "partner-wj", "site_id": SEED_SITE_ID, "name": SEED_PARTNER_NAMES["partner-wj"]},
            ]
        )
    for partner_id, partner_name in SEED_PARTNER_NAMES.items():
        partners.update_one({"id": partner_id}, {"$set": {"site_id": SEED_SITE_ID, "name": partner_name}})

    if workers.count_documents({}) == 0:
        workers.insert_many(
            [
                {
                    "id": "worker-1",
                    "site_id": SEED_SITE_ID,
                    "name": "강규중",
                    "phone": "010-5512-4826",
                    "trade": "배관-건축",
                    "company": SEED_PARTNER_NAMES["partner-wj"],
                    "role_label": "협력업체 근로자",
                    "first_visit_at": "2026-01-14",
                    "education_completed": False,
                    "attendance_today": False,
                    "mobile_access_enabled": True,
                    "phone_verified_at": None,
                },
                {
                    "id": "worker-2",
                    "site_id": SEED_SITE_ID,
                    "name": "고건우",
                    "phone": "010-7537-0570",
                    "trade": "기계설비-일반",
                    "company": SEED_PARTNER_NAMES["partner-wj"],
                    "role_label": "협력업체 관리자",
                    "first_visit_at": "2025-12-10",
                    "education_completed": False,
                    "attendance_today": False,
                    "mobile_access_enabled": True,
                    "phone_verified_at": None,
                },
                {
                    "id": "worker-3",
                    "site_id": SEED_SITE_ID,
                    "name": "고승철",
                    "phone": "010-8451-7769",
                    "trade": "철거",
                    "company": "미래환경철거",
                    "role_label": "협력업체 근로자",
                    "first_visit_at": "2026-01-05",
                    "education_completed": False,
                    "attendance_today": False,
                    "mobile_access_enabled": True,
                    "phone_verified_at": None,
                },
                {
                    "id": "worker-qa",
                    "site_id": SEED_SITE_ID,
                    "name": "김현우",
                    "phone": "010-6677-2804",
                    "trade": "안전관리",
                    "company": "대한안전산업연구원 시범운영",
                    "role_label": "시범운영 근로자",
                    "first_visit_at": "2026-03-31",
                    "education_completed": False,
                    "attendance_today": False,
                    "mobile_access_enabled": True,
                    "phone_verified_at": None,
                },
            ]
        )
    workers.update_one(
        {"id": "worker-1"},
        {"$set": {"site_id": SEED_SITE_ID, "company": SEED_PARTNER_NAMES["partner-wj"]}},
    )
    workers.update_one(
        {"id": "worker-2"},
        {"$set": {"site_id": SEED_SITE_ID, "company": SEED_PARTNER_NAMES["partner-wj"]}},
    )
    workers.update_one(
        {"id": "worker-3"},
        {"$set": {"site_id": SEED_SITE_ID, "company": "미래환경철거"}},
    )
    workers.update_one(
        {"id": "worker-qa"},
        {
            "$set": {
                "site_id": SEED_SITE_ID,
                "company": "대한안전산업연구원 시범운영",
                "role_label": "시범운영 근로자",
                "mobile_access_enabled": True,
            }
        },
    )

    for payload in _seed_documents():
        _upsert_seed_document(documents, payload)

    if approvals.count_documents({}) == 0:
        approvals.insert_many(
            [
                {
                    "id": "approval-risk-26-031",
                    "document_id": "risk-26-031",
                    "title": "상시 위험성평가 - 전기",
                    "document_type": "risk_assessment",
                    "requester_id": SEED_ADMIN_ID,
                    "requester_name": "김재민",
                    "reviewer_id": None,
                    "reviewer_name": None,
                    "requested_at": _now(),
                    "status": "submitted",
                    "decision_note": None,
                },
                {
                    "id": "approval-permit-26-011",
                    "document_id": "permit-26-011",
                    "title": "작업허가서 - 구조보강공사",
                    "document_type": "work_permit",
                    "requester_id": SEED_ADMIN_ID,
                    "requester_name": "박해선",
                    "reviewer_id": None,
                    "reviewer_name": None,
                    "requested_at": _now(),
                    "status": "submitted",
                    "decision_note": None,
                },
            ]
        )

    if announcements.count_documents({}) == 0:
        announcements.insert_many(
            [
                {
                    "id": "ann-1",
                    "title": "신규 작업자 증가에 따른 특별 안전교육 실시",
                    "scope": "company",
                    "created_at": _now(),
                },
                {
                    "id": "ann-2",
                    "title": "지상 14층 코어 타공 구간 통제 강화",
                    "scope": "site",
                    "created_at": _now(),
                },
            ]
        )

    if attendance_records.count_documents({}) == 0:
        attendance_records.insert_one(
            {
                "id": "attendance-seed",
                "worker_id": "worker-2",
                "site_id": SEED_SITE_ID,
                "checked_in_at": _now(),
                "checked_out_at": None,
                "source": "admin",
            }
        )

    if education_records.count_documents({}) == 0:
        education_records.insert_one(
            {
                "id": "education-seed",
                "worker_id": "worker-2",
                "site_id": SEED_SITE_ID,
                "document_id": "edu-20260331",
                "signed_at": _now(),
            }
        )

    if tbm_signatures.count_documents({}) == 0:
        tbm_signatures.insert_one(
            {
                "id": "tbm-sign-seed",
                "worker_id": "worker-2",
                "site_id": SEED_SITE_ID,
                "document_id": "tbm-20260331",
                "signed_at": _now(),
            }
        )

    if hazard_reports.count_documents({}) == 0:
        hazard_reports.insert_one(
            {
                "id": "hazard-seed",
                "worker_id": "worker-2",
                "worker_name": "고건우",
                "site_id": SEED_SITE_ID,
                "title": "복도 적치물 주의",
                "description": "11층 복도에 자재가 잠시 적치되어 있어 보행 주의가 필요합니다.",
                "photo_urls": [],
                "status": "received",
                "created_at": _now(),
            }
        )

    if mobile_sessions.count_documents({}) == 0:
        mobile_sessions.insert_one(
            {
                "id": "mobile-session-seed",
                "worker_id": "worker-1",
                "site_id": SEED_SITE_ID,
                "entry_token": "seed-entry-worker-1",
                "entry_url": f"/m?entry=seed-entry-worker-1",
                "status": "active",
                "issued_at": _now(),
                "expires_at": _now() + timedelta(hours=24),
                "used_at": None,
            }
        )

    if message_logs.count_documents({}) == 0:
        message_logs.insert_one(
            {
                "id": "message-log-seed",
                "worker_id": "worker-1",
                "phone": "010-3167-7340",
                "message_type": "entry_link",
                "status": "skipped",
                "provider_response": "seed",
                "sent_at": _now(),
            }
        )

    if acknowledgements.count_documents({}) == 0:
        acknowledgements.insert_one(
            {
                "id": "ack-seed",
                "worker_id": "worker-2",
                "site_id": SEED_SITE_ID,
                "document_id": "notice-20260331",
                "acknowledged_at": _now(),
            }
        )

    if ppe_issues.count_documents({}) == 0:
        ppe_issues.insert_one(
            {
                "id": "ppe-seed",
                "worker_id": "worker-2",
                "worker_name": "고건우",
                "item_name": "안전모",
                "quantity": 1,
                "issue_date": _today(),
                "issuer_name": "이윤범",
                "note": "신규 입장자 지급",
            }
        )

    if special_permissions.count_documents({}) == 0:
        special_permissions.insert_one(
            {
                "id": "permission-seed",
                "worker_id": "worker-2",
                "worker_name": "고건우",
                "permission_type": "야간작업 출입",
                "starts_on": _today(),
                "ends_on": _today(),
                "approval_status": "approved",
                "note": "특별 작업 승인",
            }
        )

    if work_journals.count_documents({}) == 0:
        work_journals.insert_one(
            {
                "id": "journal-seed",
                "site_id": SEED_SITE_ID,
                "work_date": _today(),
                "trade": "설비",
                "workforce_count": 12,
                "equipment": "고소작업대, 절단기",
                "issue_notes": "복도 적치물 관리 필요",
                "action_notes": "오후 순회 시 정리 완료",
            }
        )

    if common_tasks.count_documents({}) == 0:
        common_tasks.insert_one(
            {
                "id": "common-task-seed",
                "site_id": SEED_SITE_ID,
                "task_date": _today(),
                "category": "전달사항",
                "title": "야간 작업 전 화기감시 재확인",
                "notes": "작업허가서 승인 여부와 소화기 위치 확인",
                "owner_name": "이윤범",
            }
        )

    if checklist_templates.count_documents({}) == 0:
        checklist_templates.insert_many(
            [
                {
                    "id": "template-self-check",
                    "title": "현장관리자 셀프 체크리스트",
                    "category": "현장관리자",
                    "checklist_items": ["출입통제 점검", "PPE 착용 확인", "통로 적치 상태 확인"],
                    "note": "일일 시작 전 확인",
                    "site_id": SEED_SITE_ID,
                    "created_at": _now(),
                },
                {
                    "id": "template-fire",
                    "title": "화재·폭발 체크리스트",
                    "category": "화재·폭발",
                    "checklist_items": ["화기작업 허가", "소화기 비치", "가연물 제거"],
                    "note": None,
                    "site_id": SEED_SITE_ID,
                    "created_at": _now(),
                },
            ]
        )

    if checklist_executions.count_documents({}) == 0:
        checklist_executions.insert_one(
            {
                "id": "execution-self-check-seed",
                "title": "현장관리자 셀프 체크 03-31",
                "template_id": "template-self-check",
                "template_title": "현장관리자 셀프 체크리스트",
                "site_id": SEED_SITE_ID,
                "work_date": _today(),
                "inspector_name": "이윤범",
                "items": [
                    {"label": "출입통제 점검", "status": "ok", "note": None, "action_note": None, "photo_urls": []},
                    {"label": "PPE 착용 확인", "status": "issue", "note": "일부 작업자 재안내", "action_note": "오전 조회 직후 재안내", "photo_urls": []},
                    {"label": "통로 적치 상태 확인", "status": "ok", "note": None, "action_note": None, "photo_urls": []},
                ],
                "summary": "일부 PPE 재교육 필요",
                "created_at": _now(),
            }
        )

    if safety_budget.count_documents({}) == 0:
        safety_budget.insert_one(
            {
                "id": "budget-seed",
                "site_id": SEED_SITE_ID,
                "month": "2026-03",
                "category": "안전교육",
                "status": "active",
                "budget_amount": 500000,
                "spent_amount": 320000,
                "note": "신규채용 교육 및 PPE 안내물 제작",
                "created_at": _now(),
            }
        )

    if base_documents.count_documents({}) == 0:
        base_documents.insert_many(
            [
                {
                    "id": "base-doc-seed-1",
                    "site_id": SEED_SITE_ID,
                    "title": "안전관리계획서",
                    "status": "ready",
                    "owner_name": "이윤범",
                    "updated_at": _now(),
                    "note": "2026년 1분기 갱신",
                },
                {
                    "id": "base-doc-seed-2",
                    "site_id": SEED_SITE_ID,
                    "title": "비상연락망",
                    "status": "needs_update",
                    "owner_name": "박해선",
                    "updated_at": _now(),
                    "note": "협력사 변경 반영 필요",
                },
            ]
        )


def _strip_internal(document: dict | None) -> dict | None:
    if document is None:
        return None
    return {key: value for key, value in document.items() if key != "_id"}


def _today_start_end() -> tuple[datetime, datetime]:
    now = _now()
    start = datetime.combine(now.date(), datetime.min.time(), tzinfo=LOCAL_TZ)
    end = datetime.combine(now.date(), datetime.max.time(), tzinfo=LOCAL_TZ)
    return start, end


def _is_worker_targeted_for_document(worker: dict, document: SafetyDocument) -> bool:
    eligible_workers = _eligible_workers_for_document(document)
    return any(item["id"] == worker["id"] for item in eligible_workers)


def _list_today_documents_for_worker(worker: dict, document_types: list[DocumentType]) -> list[SafetyDocument]:
    query = {
        "site_id": worker["site_id"],
        "document_type": {"$in": [document_type.value for document_type in document_types]},
        "work_date": _today(),
    }
    documents = mongo.get_collection("documents").find(query).sort("created_at", -1)
    results: list[SafetyDocument] = []
    for document in documents:
        parsed = SafetyDocument(**_strip_internal(document))
        if _is_worker_targeted_for_document(worker, parsed):
            results.append(parsed)
    return results


def _today_signature_exists(worker_id: str, document_id: str, collection_name: str) -> bool:
    start, end = _today_start_end()
    return (
        mongo.get_collection(collection_name).count_documents(
            {
                "worker_id": worker_id,
                "document_id": document_id,
                "signed_at": {"$gte": start, "$lte": end},
            }
        )
        > 0
    )


def _acknowledgement_exists(worker_id: str, document_id: str) -> bool:
    return mongo.get_collection("document_acknowledgements").count_documents({"worker_id": worker_id, "document_id": document_id}) > 0


def _worker_today_context(worker_id: str) -> dict[str, bool | int | str | None]:
    worker = _worker_document(worker_id)
    start, end = _today_start_end()
    attendance = mongo.get_collection("attendance_records").find_one(
        {"worker_id": worker_id, "checked_in_at": {"$gte": start, "$lte": end}},
        sort=[("checked_in_at", -1)],
    )
    if worker is None:
        return {
            "attendance_today": False,
            "today_checked_in_at": None,
            "today_checked_out_at": None,
            "today_check_in_source": None,
            "tbm_signed_today": False,
            "education_signed_today": False,
            "hazard_report_open_count": 0,
            "today_tbm_id": None,
            "today_education_id": None,
        }

    tbm_documents = _list_today_documents_for_worker(worker, [DocumentType.tbm])
    education_documents = _list_today_documents_for_worker(worker, [DocumentType.safety_education])
    tbm_doc = tbm_documents[0] if tbm_documents else None
    edu_doc = education_documents[0] if education_documents else None
    tbm_signed = bool(tbm_doc and _today_signature_exists(worker_id, tbm_doc.id, "tbm_signatures"))
    education_signed = bool(edu_doc and _today_signature_exists(worker_id, edu_doc.id, "education_records"))
    open_reports = mongo.get_collection("hazard_reports").count_documents(
        {"worker_id": worker_id, "status": {"$in": ["received", "reviewing"]}}
    )
    return {
        "attendance_today": attendance is not None and attendance.get("checked_out_at") is None,
        "today_checked_in_at": attendance.get("checked_in_at") if attendance else None,
        "today_checked_out_at": attendance.get("checked_out_at") if attendance else None,
        "today_check_in_source": attendance.get("source") if attendance else None,
        "tbm_signed_today": tbm_signed,
        "education_signed_today": education_signed,
        "hazard_report_open_count": open_reports,
        "today_tbm_id": tbm_doc.id if tbm_doc else None,
        "today_education_id": edu_doc.id if edu_doc else None,
    }


def _hazard_report_from_document(document: dict) -> HazardReport:
    report = _strip_internal(document)
    if "review_note" not in report:
        report["review_note"] = None
    if "reviewed_by" not in report:
        report["reviewed_by"] = None
    if "reviewed_at" not in report:
        report["reviewed_at"] = None
    if "resolved_at" not in report:
        report["resolved_at"] = None
    return HazardReport(**report)


def _active_mobile_session(worker_id: str) -> dict | None:
    return mongo.get_collection("worker_mobile_sessions").find_one(
        {"worker_id": worker_id, "status": "active", "expires_at": {"$gt": _now()}},
        sort=[("issued_at", -1)],
    )


def _worker_document(worker_id: str) -> dict | None:
    return mongo.get_collection("workers").find_one({"id": worker_id})


def _session_model(document: dict) -> WorkerMobileSession:
    return WorkerMobileSession(**_strip_internal(document))


def _message_log_model(document: dict) -> MessageLog:
    return MessageLog(**_strip_internal(document))


def _signature_record_model(document: dict, worker: dict, session: dict | None) -> DocumentSignatureRecord:
    clean = _strip_internal(document)
    return DocumentSignatureRecord(
        id=clean["id"],
        worker_id=clean["worker_id"],
        worker_name=worker["name"],
        company=worker["company"],
        trade=worker["trade"],
        document_id=clean["document_id"],
        document_type=clean.get("document_type", ""),
        signed_at=clean.get("signed_at"),
        signature_name=clean.get("signature_name"),
        note=clean.get("note"),
        signature_url=clean.get("signature_url"),
        status="signed" if clean.get("signed_at") else "pending",
        active_entry_url=session["entry_url"] if session else None,
        active_entry_expires_at=session.get("expires_at") if session else None,
    )


def _acknowledgement_record_model(document: dict, worker: dict, session: dict | None) -> DocumentAcknowledgementRecord:
    clean = _strip_internal(document)
    return DocumentAcknowledgementRecord(
        id=clean["id"],
        worker_id=clean["worker_id"],
        worker_name=worker["name"],
        company=worker["company"],
        trade=worker["trade"],
        document_id=clean["document_id"],
        acknowledged_at=clean.get("acknowledged_at"),
        status="acknowledged" if clean.get("acknowledged_at") else "pending",
        active_entry_url=session["entry_url"] if session else None,
        active_entry_expires_at=session.get("expires_at") if session else None,
    )


def _eligible_workers_for_document(document: SafetyDocument) -> list[dict]:
    workers = list(mongo.get_collection("workers").find({"site_id": document.site_id}).sort("name"))
    if document.document_type == DocumentType.tbm:
        targets = [str(item).strip() for item in document.payload.get("signature_targets", []) if str(item).strip()]
        if targets:
            return [worker for worker in workers if worker["company"] in targets]
    if document.document_type in {DocumentType.hazard_notice, DocumentType.safety_education}:
        targets = [str(item).strip() for item in document.payload.get("target_companies", []) if str(item).strip()]
        if targets:
            return [worker for worker in workers if worker["company"] in targets]
    if document.document_type == DocumentType.work_instruction:
        targets = [str(item).strip() for item in document.payload.get("acknowledgement_targets", []) if str(item).strip()]
        if targets:
            return [worker for worker in workers if worker["company"] in targets]
    return workers


def get_site_by_id(site_id: str) -> Site | None:
    document = _strip_internal(mongo.get_collection("sites").find_one({"id": site_id}))
    return Site(**document) if document else None


def list_sites() -> list[Site]:
    return [Site(**_strip_internal(document)) for document in mongo.get_collection("sites").find()]


def list_partner_companies(site_id: str) -> list[PartnerCompany]:
    documents = mongo.get_collection("partner_companies").find({"site_id": site_id}).sort("name")
    return [PartnerCompany(**_strip_internal(document)) for document in documents]


def get_user_by_email(email: str) -> dict | None:
    return mongo.get_collection("users").find_one({"email": email})


def get_user_by_id(user_id: str) -> User | None:
    document = _strip_internal(mongo.get_collection("users").find_one({"id": user_id}))
    if document is None:
        return None
    document.pop("password_hash", None)
    return User(**document)


def _worker_profile_from_document(document: dict) -> WorkerProfile:
    worker = _strip_internal(document)
    if "mobile_access_enabled" not in worker:
        worker["mobile_access_enabled"] = True
    if "phone_verified_at" not in worker:
        worker["phone_verified_at"] = None
    context = _worker_today_context(worker["id"])
    worker["attendance_today"] = bool(context["attendance_today"])
    worker["today_checked_in_at"] = context["today_checked_in_at"]
    worker["today_checked_out_at"] = context["today_checked_out_at"]
    worker["today_check_in_source"] = context["today_check_in_source"]
    worker["tbm_signed_today"] = bool(context["tbm_signed_today"])
    worker["education_signed_today"] = bool(context["education_signed_today"])
    worker["hazard_report_open_count"] = int(context["hazard_report_open_count"])
    worker["education_completed"] = bool(context["education_signed_today"])
    session = _active_mobile_session(worker["id"])
    worker["active_entry_session_id"] = session["id"] if session else None
    worker["active_entry_url"] = session["entry_url"] if session else None
    worker["active_entry_expires_at"] = session["expires_at"] if session else None
    return WorkerProfile(**worker)


def list_worker_profiles() -> list[WorkerProfile]:
    documents = mongo.get_collection("workers").find().sort("name")
    return [_worker_profile_from_document(document) for document in documents]


def get_worker_profile(worker_id: str) -> WorkerProfile | None:
    document = mongo.get_collection("workers").find_one({"id": worker_id})
    return _worker_profile_from_document(document) if document else None


def create_worker(payload: dict) -> WorkerProfile:
    worker = {
        "id": f"worker-{uuid4().hex[:8]}",
        "site_id": SEED_SITE_ID,
        "name": payload["name"],
        "phone": payload["phone"],
        "trade": payload["trade"],
        "company": payload["company"],
        "role_label": "협력업체 근로자",
        "first_visit_at": date.today().isoformat(),
        "education_completed": False,
        "attendance_today": False,
        "mobile_access_enabled": True,
        "phone_verified_at": None,
    }
    mongo.get_collection("workers").insert_one(worker)
    return _worker_profile_from_document(worker)


def list_documents(document_type: DocumentType | None = None, status: DocumentStatus | None = None, site_id: str | None = None) -> list[SafetyDocument]:
    query: dict[str, str] = {}
    if document_type is not None:
        query["document_type"] = document_type.value
    if status is not None:
        query["status"] = status.value
    if site_id is not None:
        query["site_id"] = site_id
    documents = mongo.get_collection("documents").find(query).sort("created_at", -1)
    return [SafetyDocument(**_strip_internal(document)) for document in documents]


def _history_payload_preview(document: SafetyDocument) -> dict[str, object]:
    preview: dict[str, object] = {}
    for key, value in document.payload.items():
        if isinstance(value, list):
            preview[key] = value[:3]
        else:
            preview[key] = value
        if len(preview) >= 4:
            break
    return preview


def list_document_history(
    document_type: DocumentType,
    site_id: str | None = None,
    partner_company_id: str | None = None,
    source_document_id: str | None = None,
    limit: int = 10,
) -> list[DocumentHistoryItem]:
    documents = list_documents(document_type=document_type, site_id=site_id)
    source_document = get_document_by_id(source_document_id) if source_document_id else None

    def sort_key(document: SafetyDocument):
        is_source = 1 if source_document and document.id == source_document.id else 0
        same_partner = 1 if partner_company_id and document.partner_company_id == partner_company_id else 0
        same_site = 1 if site_id and document.site_id == site_id else 0
        timestamp = document.updated_at or document.created_at
        return (is_source, same_site, same_partner, document.work_date, timestamp)

    sorted_documents = sorted(documents, key=sort_key, reverse=True)
    items: list[DocumentHistoryItem] = []
    for document in sorted_documents[:limit]:
        site = get_site_by_id(document.site_id)
        items.append(
            DocumentHistoryItem(
                id=document.id,
                title=document.title,
                document_type=document.document_type,
                site_id=document.site_id,
                site_name=site.name if site else None,
                partner_company_id=document.partner_company_id,
                partner_company=document.partner_company,
                status=document.status,
                work_date=document.work_date,
                summary=document.summary,
                payload=document.payload,
                payload_preview=_history_payload_preview(document),
                created_at=document.created_at,
                updated_at=document.updated_at,
            )
        )
    return items


def _matches_date_filters(document: SafetyDocument, date_from: date | None, date_to: date | None) -> bool:
    if date_from and document.work_date < date_from:
        return False
    if date_to and document.work_date > date_to:
        return False
    return True


def _document_matches_query(document: SafetyDocument, query: str | None) -> bool:
    if not query:
        return True
    keyword = query.strip().lower()
    if not keyword:
        return True

    candidates: list[str] = [document.title, document.summary, document.partner_company or ""]
    for value in document.payload.values():
        if isinstance(value, list):
            candidates.extend(str(item) for item in value)
        else:
            candidates.append(str(value))
    return any(keyword in candidate.lower() for candidate in candidates if candidate)


def list_document_board_items(
    document_type: DocumentType,
    status: DocumentStatus | None = None,
    site_id: str | None = None,
    delivery_status: str | None = None,
    approval_status: DocumentStatus | None = None,
    partner_company: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    q: str | None = None,
    education_category: str | None = None,
) -> list[DocumentBoardItem]:
    documents = list_documents(document_type=document_type, status=status or approval_status, site_id=site_id)
    items: list[DocumentBoardItem] = []
    partner_keyword = partner_company.strip().lower() if partner_company else None
    education_keyword = education_category.strip().lower() if education_category else None

    for document in documents:
        if not _matches_date_filters(document, date_from, date_to):
            continue
        if partner_keyword and partner_keyword not in (document.partner_company or "").lower():
            continue
        if not _document_matches_query(document, q):
            continue
        if education_keyword and document.document_type == DocumentType.safety_education:
            category = str(document.payload.get("education_category") or "").lower()
            if education_keyword not in category:
                continue

        delivery_summary = None
        if document.document_type in {
            DocumentType.tbm,
            DocumentType.safety_education,
            DocumentType.hazard_notice,
            DocumentType.work_instruction,
        }:
            delivery_summary = build_document_delivery_summary(document.id)
            if delivery_status == "pending" and delivery_summary.pending_count == 0:
                continue
            if delivery_status == "completed" and delivery_summary.pending_count > 0:
                continue

        items.append(DocumentBoardItem(**document.model_dump(), delivery_summary=delivery_summary))

    return items


def get_document_by_id(document_id: str) -> SafetyDocument | None:
    document = _strip_internal(mongo.get_collection("documents").find_one({"id": document_id}))
    return SafetyDocument(**document) if document else None


def create_document(document_type: DocumentType, payload: dict, author: User) -> SafetyDocument:
    partner_name = None
    if payload.get("partner_company_id"):
        partner = mongo.get_collection("partner_companies").find_one({"id": payload["partner_company_id"]})
        partner_name = partner["name"] if partner else None

    document = {
        "id": f"{document_type.value}-{uuid4().hex[:8]}",
        "site_id": payload["site_id"],
        "document_type": document_type.value,
        "title": payload["title"],
        "status": "draft",
        "author_id": author.id,
        "author_name": author.name,
        "approved_by": None,
        "partner_company_id": payload.get("partner_company_id"),
        "partner_company": partner_name,
        "work_date": payload["work_date"],
        "summary": payload["summary"],
        "payload": payload["payload"],
        "created_at": _now(),
        "updated_at": _now(),
        "submitted_at": None,
        "approved_at": None,
    }
    mongo.get_collection("documents").insert_one(document)
    return SafetyDocument(**document)


def update_document(document_id: str, payload: dict) -> SafetyDocument | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    if "partner_company_id" in updates and updates["partner_company_id"]:
        partner = mongo.get_collection("partner_companies").find_one({"id": updates["partner_company_id"]})
        updates["partner_company"] = partner["name"] if partner else None
    updates["updated_at"] = _now()
    mongo.get_collection("documents").update_one({"id": document_id}, {"$set": updates})
    return get_document_by_id(document_id)


def submit_document_for_approval(document_id: str, requester: User) -> ApprovalRequest | None:
    document = get_document_by_id(document_id)
    if document is None:
        return None

    now = _now()
    mongo.get_collection("documents").update_one(
        {"id": document_id},
        {"$set": {"status": "submitted", "submitted_at": now, "updated_at": now}},
    )
    approval_payload = {
        "title": document.title,
        "document_type": document.document_type.value,
        "requester_id": requester.id,
        "requester_name": requester.name,
        "reviewer_id": None,
        "reviewer_name": None,
        "requested_at": now,
        "status": "submitted",
        "decision_note": None,
    }

    existing = mongo.get_collection("approvals").find_one({"document_id": document_id})
    if existing:
        mongo.get_collection("approvals").update_one({"document_id": document_id}, {"$set": approval_payload})
        updated = mongo.get_collection("approvals").find_one({"document_id": document_id})
    else:
        created = {"id": f"approval-{uuid4().hex[:8]}", "document_id": document_id, **approval_payload}
        mongo.get_collection("approvals").insert_one(created)
        updated = created

    return ApprovalRequest(**_strip_internal(updated))


def list_approval_requests() -> list[ApprovalRequest]:
    approvals = mongo.get_collection("approvals").find().sort("requested_at", -1)
    return [ApprovalRequest(**_strip_internal(document)) for document in approvals]


def update_approval(approval_id: str, status: DocumentStatus, reviewer: User, decision_note: str | None = None) -> ApprovalRequest | None:
    approval = mongo.get_collection("approvals").find_one({"id": approval_id})
    if approval is None:
        return None

    updates = {
        "status": status.value,
        "reviewer_id": reviewer.id,
        "reviewer_name": reviewer.name,
        "decision_note": decision_note,
    }
    mongo.get_collection("approvals").update_one({"id": approval_id}, {"$set": updates})

    document_updates = {"status": status.value, "updated_at": _now()}
    if status == DocumentStatus.approved:
        document_updates["approved_at"] = _now()
        document_updates["approved_by"] = reviewer.name
    mongo.get_collection("documents").update_one({"id": approval["document_id"]}, {"$set": document_updates})

    updated = mongo.get_collection("approvals").find_one({"id": approval_id})
    return ApprovalRequest(**_strip_internal(updated))


def list_announcements() -> list[Announcement]:
    announcements = mongo.get_collection("announcements").find().sort("created_at", -1).limit(5)
    return [Announcement(**_strip_internal(document)) for document in announcements]


def list_hazard_reports(
    site_id: str | None = None,
    status: str | None = None,
    worker_id: str | None = None,
    q: str | None = None,
) -> list[HazardReport]:
    query: dict[str, object] = {}
    if site_id is not None:
        query["site_id"] = site_id
    if status is not None:
        query["status"] = status
    if worker_id is not None:
        query["worker_id"] = worker_id
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"worker_name": {"$regex": q, "$options": "i"}},
        ]
    reports = mongo.get_collection("hazard_reports").find(query).sort("created_at", -1)
    return [_hazard_report_from_document(document) for document in reports]


def get_hazard_report_by_id(report_id: str) -> HazardReport | None:
    report = mongo.get_collection("hazard_reports").find_one({"id": report_id})
    return _hazard_report_from_document(report) if report else None


def update_hazard_report(
    report_id: str,
    status: str,
    reviewer_name: str,
    review_note: str | None = None,
) -> HazardReport | None:
    if status not in {"received", "reviewing", "resolved"}:
        return None
    existing = mongo.get_collection("hazard_reports").find_one({"id": report_id})
    if existing is None:
        return None

    now = _now()
    updates: dict[str, object] = {
        "status": status,
        "reviewed_by": reviewer_name,
        "reviewed_at": now,
        "review_note": review_note.strip() if review_note else None,
    }
    updates["resolved_at"] = now if status == "resolved" else None
    mongo.get_collection("hazard_reports").update_one({"id": report_id}, {"$set": updates})
    updated = mongo.get_collection("hazard_reports").find_one({"id": report_id})
    return _hazard_report_from_document(updated) if updated else None


def build_dashboard(site_id: str) -> DashboardResponse:
    site = get_site_by_id(site_id)
    start, end = _today_start_end()
    today_workers = mongo.get_collection("attendance_records").count_documents(
        {"site_id": site_id, "checked_in_at": {"$gte": start, "$lte": end}, "checked_out_at": None}
    )
    pending_approvals = mongo.get_collection("documents").count_documents({"site_id": site_id, "status": "submitted"})
    draft_documents = mongo.get_collection("documents").count_documents({"site_id": site_id, "status": "draft"})
    hazard_alerts = mongo.get_collection("hazard_reports").count_documents({"site_id": site_id, "status": {"$in": ["received", "reviewing"]}})
    today_documents = list_documents(site_id=site_id)
    today_tbm = [document for document in today_documents if document.document_type == DocumentType.tbm and str(document.work_date) == _today()]
    today_education = [
        document
        for document in today_documents
        if document.document_type == DocumentType.safety_education and str(document.work_date) == _today()
    ]
    today_notices = [
        document
        for document in today_documents
        if document.document_type == DocumentType.hazard_notice and str(document.work_date) == _today()
    ]
    recent_documents = list_documents(site_id=site_id)[:3]
    tasks = []
    for item in recent_documents:
        payload = item.payload
        tasks.append(
            DashboardTask(
                team=item.partner_company or "현장 공통",
                summary=payload.get("work_summary") or payload.get("work_type") or payload.get("work_name") or item.summary,
                zone=payload.get("work_zone") or payload.get("work_area") or "현장 전역",
                risk_level="high" if item.status == DocumentStatus.submitted else "medium",
            )
        )
    return DashboardResponse(
        site=site,
        stats=DashboardStats(
            today_workers=today_workers,
            pending_approvals=pending_approvals,
            draft_documents=draft_documents,
            hazard_alerts=hazard_alerts,
            unacknowledged_notices=sum(_count_pending_acknowledgements(document) for document in today_notices),
            unsigned_tbm=sum(_count_pending_signatures(document, "tbm_signatures") for document in today_tbm),
            incomplete_education=sum(_count_pending_signatures(document, "education_records") for document in today_education),
        ),
        recent_announcements=list_announcements(),
        today_tasks=tasks,
    )


def _mobile_identity_from_worker(worker: dict) -> MobileWorkerIdentity:
    context = _worker_today_context(worker["id"])
    site = get_site_by_id(worker["site_id"])
    return MobileWorkerIdentity(
        worker_id=worker["id"],
        worker_name=worker["name"],
        company=worker["company"],
        trade=worker["trade"],
        site_id=worker["site_id"],
        site_name=site.name if site else "현장 미확인",
        attendance_today=bool(context["attendance_today"]),
        today_checked_in_at=context["today_checked_in_at"],
        today_checked_out_at=context["today_checked_out_at"],
        education_signed_today=bool(context["education_signed_today"]),
        tbm_signed_today=bool(context["tbm_signed_today"]),
    )


def get_mobile_worker_by_id(worker_id: str) -> MobileWorkerIdentity | None:
    worker = mongo.get_collection("workers").find_one(
        {"id": worker_id, "$or": [{"mobile_access_enabled": True}, {"mobile_access_enabled": {"$exists": False}}]}
    )
    return _mobile_identity_from_worker(worker) if worker else None


def create_mobile_auth_challenge(phone: str) -> tuple[str, str, str] | None:
    worker = mongo.get_collection("workers").find_one(
        {"phone": phone, "$or": [{"mobile_access_enabled": True}, {"mobile_access_enabled": {"$exists": False}}]}
    )
    if worker is None:
        return None
    challenge_token = create_mobile_challenge_token(worker["id"], worker["phone"])
    site = get_site_by_id(worker["site_id"])
    return challenge_token, worker["name"], site.name if site else "현장 미확인"


def create_worker_mobile_session(worker_id: str) -> WorkerMobileSession | None:
    worker = _worker_document(worker_id)
    if worker is None:
        return None
    active = _active_mobile_session(worker_id)
    if active:
        return _session_model(active)
    entry_token = uuid4().hex
    session = {
        "id": f"entry-{uuid4().hex[:8]}",
        "worker_id": worker_id,
        "site_id": worker["site_id"],
        "entry_token": entry_token,
        "entry_url": f"/m?entry={entry_token}",
        "status": "active",
        "issued_at": _now(),
        "expires_at": _now() + timedelta(hours=24),
        "used_at": None,
    }
    mongo.get_collection("worker_mobile_sessions").insert_one(session)
    return _session_model(session)


def verify_worker_mobile_entry(entry_token: str) -> tuple[str, MobileWorkerIdentity] | None:
    session = mongo.get_collection("worker_mobile_sessions").find_one(
        {"entry_token": entry_token, "status": "active", "expires_at": {"$gt": _now()}}
    )
    if session is None:
        return None
    worker = _worker_document(session["worker_id"])
    if worker is None:
        return None
    mongo.get_collection("worker_mobile_sessions").update_one(
        {"id": session["id"]},
        {"$set": {"used_at": _now()}},
    )
    verified_at = _now()
    mongo.get_collection("workers").update_one({"id": worker["id"]}, {"$set": {"phone_verified_at": verified_at}})
    token = create_mobile_access_token(worker["id"], worker["phone"])
    return token, _mobile_identity_from_worker(worker)


def verify_mobile_auth_challenge(worker_id: str, verification_code: str) -> tuple[str, MobileWorkerIdentity] | None:
    worker = mongo.get_collection("workers").find_one(
        {"id": worker_id, "$or": [{"mobile_access_enabled": True}, {"mobile_access_enabled": {"$exists": False}}]}
    )
    if worker is None:
        return None
    if worker["phone"][-4:] != verification_code:
        return None
    verified_at = _now()
    mongo.get_collection("workers").update_one({"id": worker_id}, {"$set": {"phone_verified_at": verified_at}})
    worker["phone_verified_at"] = verified_at
    token = create_mobile_access_token(worker_id, worker["phone"])
    return token, _mobile_identity_from_worker(worker)


def get_mobile_me(worker_id: str) -> MobileWorkerIdentity | None:
    return get_mobile_worker_by_id(worker_id)


def get_mobile_notices(site_id: str, worker_id: str) -> list[MobileNotice]:
    notices: list[MobileNotice] = []
    announcements = (
        mongo.get_collection("announcements")
        .find({"$or": [{"scope": "company"}, {"scope": "site"}]})
        .sort("created_at", -1)
        .limit(5)
    )
    notices.extend(MobileNotice(**_strip_internal(document)) for document in announcements)

    notice_documents = (
        mongo.get_collection("documents")
        .find({"site_id": site_id, "document_type": {"$in": ["hazard_notice", "work_instruction"]}})
        .sort("created_at", -1)
        .limit(10)
    )
    for document in notice_documents:
        clean = _strip_internal(document)
        acknowledged = (
            mongo.get_collection("document_acknowledgements").count_documents(
                {"worker_id": worker_id, "document_id": clean["id"]}
            )
            > 0
        )
        notices.append(
            MobileNotice(
                id=clean["id"],
                title=clean["title"],
                scope=clean["document_type"],
                created_at=clean["created_at"],
                document_id=clean["id"],
                document_type=clean["document_type"],
                acknowledged=acknowledged,
                requires_acknowledgement=True,
            )
        )
    return notices


def get_mobile_today_brief(worker_id: str) -> MobileTodayBrief | None:
    worker = mongo.get_collection("workers").find_one({"id": worker_id})
    if worker is None:
        return None
    context = _worker_today_context(worker_id)
    reasons = []
    pending_signatures: list[MobilePendingItem] = []
    pending_acknowledgements: list[MobilePendingItem] = []
    if get_site_by_id(worker["site_id"]) is None:
        reasons.append("현장 정보가 연결되지 않았습니다. 관리자에게 문의해 주세요.")

    if context["today_tbm_id"] and not context["tbm_signed_today"]:
        tbm_doc = mongo.get_collection("documents").find_one({"id": context["today_tbm_id"]})
        if tbm_doc:
            reasons.append("TBM 확인이 필요합니다.")
            pending_signatures.append(
                MobilePendingItem(document_id=tbm_doc["id"], title=tbm_doc["title"], document_type="tbm")
            )

    if context["today_education_id"] and not context["education_signed_today"]:
        education_doc = mongo.get_collection("documents").find_one({"id": context["today_education_id"]})
        if education_doc:
            reasons.append("안전교육 확인이 필요합니다.")
            pending_signatures.append(
                MobilePendingItem(
                    document_id=education_doc["id"],
                    title=education_doc["title"],
                    document_type="safety_education",
                )
            )

    today_ack_documents = _list_today_documents_for_worker(worker, [DocumentType.hazard_notice, DocumentType.work_instruction])
    has_pending_notice = False
    has_pending_instruction = False
    for document in today_ack_documents:
        already_acknowledged = _acknowledgement_exists(worker_id, document.id)
        if not already_acknowledged:
            pending_acknowledgements.append(
                MobilePendingItem(
                    document_id=document.id,
                    title=document.title,
                    document_type=document.document_type.value,
                )
            )
            if document.document_type == DocumentType.hazard_notice:
                has_pending_notice = True
            if document.document_type == DocumentType.work_instruction:
                has_pending_instruction = True

    if has_pending_notice:
        reasons.append("유해·위험 공지 확인이 필요합니다.")
    if has_pending_instruction:
        reasons.append("작업지시 확인이 필요합니다.")

    tbm_doc = mongo.get_collection("documents").find_one({"id": context["today_tbm_id"]}) if context["today_tbm_id"] else None
    summary = tbm_doc["summary"] if tbm_doc else "오늘 작업 요약이 아직 등록되지 않았습니다."
    return MobileTodayBrief(
        summary=summary,
        check_in_allowed=not reasons,
        reasons_blocking=reasons,
        today_tbm_id=context["today_tbm_id"],
        today_education_id=context["today_education_id"],
        pending_acknowledgements=pending_acknowledgements,
        pending_signatures=pending_signatures,
    )


def get_mobile_worker_view(worker_id: str) -> MobileWorkerView | None:
    identity = get_mobile_worker_by_id(worker_id)
    if identity is None:
        return None
    brief = get_mobile_today_brief(worker_id)
    notices = get_mobile_notices(identity.site_id, worker_id)
    return MobileWorkerView(
        worker_name=identity.worker_name,
        site_name=identity.site_name,
        today_brief=brief.summary if brief else "오늘 작업 요약이 없습니다.",
        education_title="신규 위험성 전파 교육 30분",
        check_in_status="checked_in" if identity.attendance_today else "ready",
        notices=[notice.title for notice in notices],
    )


def check_in_worker(worker_id: str, source: str = "mobile") -> dict | None:
    worker = mongo.get_collection("workers").find_one({"id": worker_id})
    if worker is None:
        return None
    start, end = _today_start_end()
    existing = mongo.get_collection("attendance_records").find_one(
        {
            "worker_id": worker["id"],
            "checked_in_at": {"$gte": start, "$lte": end},
            "checked_out_at": None,
        },
        sort=[("checked_in_at", -1)],
    )
    if existing is not None:
        return _strip_internal(existing)
    record = {
        "id": f"attendance-{uuid4().hex[:8]}",
        "worker_id": worker["id"],
        "site_id": worker["site_id"],
        "checked_in_at": _now(),
        "checked_out_at": None,
        "source": source,
    }
    mongo.get_collection("workers").update_one({"id": worker_id}, {"$set": {"attendance_today": True}})
    mongo.get_collection("attendance_records").insert_one(record)
    return record


def check_out_worker(worker_id: str) -> dict | None:
    start, end = _today_start_end()
    record = mongo.get_collection("attendance_records").find_one(
        {"worker_id": worker_id, "checked_in_at": {"$gte": start, "$lte": end}, "checked_out_at": None},
        sort=[("checked_in_at", -1)],
    )
    if record is None:
        return None
    checked_out_at = _now()
    mongo.get_collection("attendance_records").update_one(
        {"id": record["id"]},
        {"$set": {"checked_out_at": checked_out_at}},
    )
    mongo.get_collection("workers").update_one({"id": worker_id}, {"$set": {"attendance_today": False}})
    record["checked_out_at"] = checked_out_at
    return _strip_internal(record)


def get_worker_today_attendance(worker_id: str) -> dict | None:
    start, end = _today_start_end()
    record = mongo.get_collection("attendance_records").find_one(
        {"worker_id": worker_id, "checked_in_at": {"$gte": start, "$lte": end}},
        sort=[("checked_in_at", -1)],
    )
    return _strip_internal(record)


def _upsert_signature_record(
    collection_name: str,
    worker_id: str,
    document_id: str,
    signature_name: str,
    signature_data_url: str,
    note: str | None = None,
) -> MobileSignResponse:
    signed_at = _now()
    signature_path, signature_url = save_signature_data_url(document_id, worker_id, signature_data_url)
    document = get_document_by_id(document_id)
    existing = mongo.get_collection(collection_name).find_one({"worker_id": worker_id, "document_id": document_id})
    payload = {
        "worker_id": worker_id,
        "site_id": document.site_id if document else SEED_SITE_ID,
        "document_id": document_id,
        "document_type": document.document_type.value if document else "",
        "signature_name": signature_name,
        "signature_path": signature_path,
        "signature_url": signature_url,
        "note": note.strip() if note else None,
        "signed_at": signed_at,
    }
    if existing:
        mongo.get_collection(collection_name).update_one({"id": existing["id"]}, {"$set": payload})
    else:
        mongo.get_collection(collection_name).insert_one({"id": f"{collection_name[:-1]}-{uuid4().hex[:8]}", **payload})
    return MobileSignResponse(success=True, signed_at=signed_at, signature_url=signature_url)


def sign_education(
    worker_id: str, document_id: str, signature_name: str, signature_data_url: str, note: str | None = None
) -> MobileSignResponse:
    return _upsert_signature_record("education_records", worker_id, document_id, signature_name, signature_data_url, note)


def sign_tbm(
    worker_id: str, document_id: str, signature_name: str, signature_data_url: str, note: str | None = None
) -> MobileSignResponse:
    return _upsert_signature_record("tbm_signatures", worker_id, document_id, signature_name, signature_data_url, note)


def list_document_signature_records(document_id: str) -> list[DocumentSignatureRecord]:
    document = get_document_by_id(document_id)
    if document is None:
        return []
    workers = _eligible_workers_for_document(document)
    collection_name = "tbm_signatures" if document.document_type == DocumentType.tbm else "education_records"
    records = {
        item["worker_id"]: _strip_internal(item)
        for item in mongo.get_collection(collection_name).find({"document_id": document_id})
    }
    rows: list[DocumentSignatureRecord] = []
    for worker in workers:
        session = _active_mobile_session(worker["id"])
        record = records.get(worker["id"])
        if record:
            rows.append(_signature_record_model(record, worker, session))
        else:
            rows.append(
                DocumentSignatureRecord(
                    id=f"pending-{document_id}-{worker['id']}",
                    worker_id=worker["id"],
                    worker_name=worker["name"],
                    company=worker["company"],
                    trade=worker["trade"],
                    document_id=document_id,
                    document_type=document.document_type.value,
                    status="pending",
                    active_entry_url=session["entry_url"] if session else None,
                    active_entry_expires_at=session.get("expires_at") if session else None,
                )
            )
    return rows


def list_document_acknowledgement_records(document_id: str) -> list[DocumentAcknowledgementRecord]:
    document = get_document_by_id(document_id)
    if document is None:
        return []
    workers = _eligible_workers_for_document(document)
    records = {
        item["worker_id"]: _strip_internal(item)
        for item in mongo.get_collection("document_acknowledgements").find({"document_id": document_id})
    }
    rows: list[DocumentAcknowledgementRecord] = []
    for worker in workers:
        session = _active_mobile_session(worker["id"])
        record = records.get(worker["id"])
        if record:
            rows.append(_acknowledgement_record_model(record, worker, session))
        else:
            rows.append(
                DocumentAcknowledgementRecord(
                    id=f"pending-ack-{document_id}-{worker['id']}",
                    worker_id=worker["id"],
                    worker_name=worker["name"],
                    company=worker["company"],
                    trade=worker["trade"],
                    document_id=document_id,
                    status="pending",
                    active_entry_url=session["entry_url"] if session else None,
                    active_entry_expires_at=session.get("expires_at") if session else None,
                )
            )
    return rows


def build_document_delivery_summary(document_id: str) -> DeliverySummaryResponse:
    document = get_document_by_id(document_id)
    if document is None:
        return DeliverySummaryResponse(eligible_count=0, completed_count=0, pending_count=0, completion_rate=0.0)
    if document.document_type in {DocumentType.tbm, DocumentType.safety_education}:
        records = list_document_signature_records(document_id)
        completed_count = sum(1 for item in records if item.status == "signed")
    else:
        records = list_document_acknowledgement_records(document_id)
        completed_count = sum(1 for item in records if item.status == "acknowledged")
    eligible_count = len(records)
    pending_count = max(eligible_count - completed_count, 0)
    completion_rate = 0.0 if eligible_count == 0 else round((completed_count / eligible_count) * 100, 1)
    return DeliverySummaryResponse(
        eligible_count=eligible_count,
        completed_count=completed_count,
        pending_count=pending_count,
        completion_rate=completion_rate,
    )


def acknowledge_document(worker_id: str, document_id: str) -> MobileSignResponse:
    acknowledged_at = _now()
    existing = mongo.get_collection("document_acknowledgements").find_one({"worker_id": worker_id, "document_id": document_id})
    document = get_document_by_id(document_id)
    payload = {
        "worker_id": worker_id,
        "site_id": document.site_id if document else SEED_SITE_ID,
        "document_id": document_id,
        "acknowledged_at": acknowledged_at,
    }
    if existing:
        mongo.get_collection("document_acknowledgements").update_one({"id": existing["id"]}, {"$set": payload})
    else:
        mongo.get_collection("document_acknowledgements").insert_one({"id": f"ack-{uuid4().hex[:8]}", **payload})
    return MobileSignResponse(success=True, signed_at=acknowledged_at, signature_url=None)


def _count_pending_acknowledgements(document: SafetyDocument) -> int:
    workers = _eligible_workers_for_document(document)
    acknowledged = mongo.get_collection("document_acknowledgements").count_documents({"document_id": document.id})
    return max(len(workers) - acknowledged, 0)


def _count_pending_signatures(document: SafetyDocument, collection_name: str) -> int:
    workers = _eligible_workers_for_document(document)
    signed = mongo.get_collection(collection_name).count_documents({"document_id": document.id})
    return max(len(workers) - signed, 0)


def send_worker_entry_sms(worker_id: str) -> MessageLog | None:
    worker = _worker_document(worker_id)
    if worker is None:
        return None
    session = create_worker_mobile_session(worker_id)
    if session is None:
        return None
    absolute_url = f"{settings.public_base_url.rstrip('/')}{session.entry_url}"
    sms_result = send_sms(worker["phone"], f"{worker['name']}님, 현장 모바일 진입 링크입니다.\n{absolute_url}", "현장 모바일 진입")
    log = {
        "id": f"message-{uuid4().hex[:8]}",
        "worker_id": worker_id,
        "phone": worker["phone"],
        "message_type": "entry_link",
        "status": sms_result["status"],
        "provider_response": sms_result.get("provider_response"),
        "sent_at": _now(),
    }
    mongo.get_collection("message_logs").insert_one(log)
    return _message_log_model(log)


def list_message_logs(worker_id: str | None = None, message_type: str | None = None) -> list[MessageLog]:
    query: dict[str, object] = {}
    if worker_id:
        query["worker_id"] = worker_id
    if message_type:
        query["message_type"] = message_type
    documents = mongo.get_collection("message_logs").find(query).sort("sent_at", -1)
    return [_message_log_model(document) for document in documents]


def send_manual_messages(worker_ids: list[str], message_type: str, body: str | None = None) -> list[MessageLog]:
    logs: list[MessageLog] = []
    for worker_id in worker_ids:
        worker = _worker_document(worker_id)
        if worker is None:
            continue
        session = create_worker_mobile_session(worker_id)
        entry_url = f"{settings.public_base_url.rstrip('/')}{session.entry_url}" if session else None
        default_body = body or f"{worker['name']}님, 현장 안내 메시지입니다."
        if entry_url and "{entry_url}" in default_body:
            message_body = default_body.replace("{entry_url}", entry_url)
        elif entry_url and message_type in {"entry_link", "document_signature", "document_acknowledgement"}:
            message_body = f"{default_body}\n{entry_url}"
        else:
            message_body = default_body
        sms_result = send_sms(worker["phone"], message_body, message_type)
        log = {
            "id": f"message-{uuid4().hex[:8]}",
            "worker_id": worker_id,
            "phone": worker["phone"],
            "message_type": message_type,
            "status": sms_result["status"],
            "provider_response": sms_result.get("provider_response"),
            "sent_at": _now(),
        }
        mongo.get_collection("message_logs").insert_one(log)
        logs.append(_message_log_model(log))
    return logs


def get_worker_activity(worker_id: str) -> WorkerActivityResponse | None:
    worker = get_worker_profile(worker_id)
    if worker is None:
        return None
    attendance_documents = mongo.get_collection("attendance_records").find({"worker_id": worker_id}).sort("checked_in_at", -1)
    attendance_records = [AttendanceRecord(**_strip_internal(document)) for document in attendance_documents]
    ppe_issues = [item for item in list_ppe_issues() if item.worker_id == worker_id]
    permissions = [item for item in list_special_permissions() if item.worker_id == worker_id]
    hazard_reports = list_hazard_reports(worker_id=worker_id)
    message_logs = list_message_logs(worker_id=worker_id)
    attendance: list[WorkerActivityEntry] = []
    for record in attendance_records[:5]:
        if record.checked_in_at:
            attendance.append(
                WorkerActivityEntry(
                    label="출근",
                    value=f"{record.source} 체크인",
                    recorded_at=record.checked_in_at,
                    category="attendance",
                )
            )
    return WorkerActivityResponse(
        worker=worker,
        attendance=attendance,
        ppe_issues=ppe_issues,
        permissions=permissions,
        hazard_reports=hazard_reports,
        messages=message_logs,
    )


def list_ppe_issues() -> list[PPEIssueRecord]:
    documents = mongo.get_collection("ppe_issues").find().sort("issue_date", -1)
    return [PPEIssueRecord(**_strip_internal(document)) for document in documents]


def create_ppe_issue(payload: dict) -> PPEIssueRecord | None:
    worker = _worker_document(payload["worker_id"])
    if worker is None:
        return None
    document = {
        "id": f"ppe-{uuid4().hex[:8]}",
        "worker_id": worker["id"],
        "worker_name": worker["name"],
        "item_name": payload["item_name"],
        "quantity": payload["quantity"],
        "issue_date": payload["issue_date"],
        "issuer_name": payload["issuer_name"],
        "note": payload.get("note"),
    }
    mongo.get_collection("ppe_issues").insert_one(document)
    return PPEIssueRecord(**document)


def list_ppe_issues_by_worker(worker_id: str) -> list[PPEIssueRecord]:
    documents = mongo.get_collection("ppe_issues").find({"worker_id": worker_id}).sort("issue_date", -1)
    return [PPEIssueRecord(**_strip_internal(document)) for document in documents]


def list_special_permissions() -> list[SpecialPermissionRecord]:
    documents = mongo.get_collection("special_permissions").find().sort("starts_on", -1)
    return [SpecialPermissionRecord(**_strip_internal(document)) for document in documents]


def create_special_permission(payload: dict) -> SpecialPermissionRecord | None:
    worker = _worker_document(payload["worker_id"])
    if worker is None:
        return None
    document = {
        "id": f"permission-{uuid4().hex[:8]}",
        "worker_id": worker["id"],
        "worker_name": worker["name"],
        "permission_type": payload["permission_type"],
        "starts_on": payload["starts_on"],
        "ends_on": payload["ends_on"],
        "approval_status": payload["approval_status"],
        "note": payload.get("note"),
    }
    mongo.get_collection("special_permissions").insert_one(document)
    return SpecialPermissionRecord(**document)


def list_special_permissions_by_worker(worker_id: str) -> list[SpecialPermissionRecord]:
    documents = mongo.get_collection("special_permissions").find({"worker_id": worker_id}).sort("starts_on", -1)
    return [SpecialPermissionRecord(**_strip_internal(document)) for document in documents]


def list_work_journals(
    site_id: str | None = None,
    work_date_from: str | None = None,
    work_date_to: str | None = None,
    trade: str | None = None,
    partner_company: str | None = None,
) -> list[WorkJournalEntry]:
    query = {"site_id": site_id} if site_id else {}
    documents = [
        WorkJournalEntry(**_strip_internal(document))
        for document in mongo.get_collection("work_journals").find(query).sort("work_date", -1)
    ]
    if work_date_from:
        documents = [item for item in documents if str(item.work_date) >= work_date_from]
    if work_date_to:
        documents = [item for item in documents if str(item.work_date) <= work_date_to]
    if trade:
        documents = [item for item in documents if trade.lower() in item.trade.lower()]
    if partner_company:
        documents = [item for item in documents if partner_company.lower() in item.partner_company.lower()]
    return documents


def get_work_journal_by_id(entry_id: str) -> WorkJournalEntry | None:
    document = mongo.get_collection("work_journals").find_one({"id": entry_id})
    return WorkJournalEntry(**_strip_internal(document)) if document else None


def create_work_journal(payload: dict) -> WorkJournalEntry:
    document = {
        "id": f"journal-{uuid4().hex[:8]}",
        "site_id": payload["site_id"],
        "work_date": payload["work_date"],
        "trade": payload["trade"],
        "workforce_count": payload["workforce_count"],
        "zone": payload.get("zone", ""),
        "partner_company": payload.get("partner_company", ""),
        "equipment": payload["equipment"],
        "work_details": payload.get("work_details", ""),
        "hazard_notes": payload.get("hazard_notes", ""),
        "special_notes": payload.get("special_notes", ""),
        "issue_notes": payload["issue_notes"],
        "action_notes": payload["action_notes"],
    }
    mongo.get_collection("work_journals").insert_one(document)
    return WorkJournalEntry(**document)


def update_work_journal(entry_id: str, payload: dict) -> WorkJournalEntry | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    mongo.get_collection("work_journals").update_one({"id": entry_id}, {"$set": updates})
    return get_work_journal_by_id(entry_id)


def clone_work_journal(entry_id: str) -> WorkJournalEntry | None:
    entry = get_work_journal_by_id(entry_id)
    if entry is None:
        return None
    return create_work_journal(
        {
            "site_id": entry.site_id,
            "work_date": _today(),
            "trade": entry.trade,
            "workforce_count": entry.workforce_count,
            "zone": entry.zone,
            "partner_company": entry.partner_company,
            "equipment": entry.equipment,
            "work_details": entry.work_details,
            "hazard_notes": entry.hazard_notes,
            "special_notes": entry.special_notes,
            "issue_notes": entry.issue_notes,
            "action_notes": entry.action_notes,
        }
    )


def list_common_tasks(
    site_id: str | None = None,
    task_date_from: str | None = None,
    task_date_to: str | None = None,
    status: str | None = None,
    category: str | None = None,
) -> list[CommonTaskEntry]:
    query = {"site_id": site_id} if site_id else {}
    documents = [
        CommonTaskEntry(**_strip_internal(document))
        for document in mongo.get_collection("common_tasks").find(query).sort("task_date", -1)
    ]
    if task_date_from:
        documents = [item for item in documents if str(item.task_date) >= task_date_from]
    if task_date_to:
        documents = [item for item in documents if str(item.task_date) <= task_date_to]
    if status:
        documents = [item for item in documents if item.status == status]
    if category:
        documents = [item for item in documents if category.lower() in item.category.lower()]
    return documents


def get_common_task_by_id(entry_id: str) -> CommonTaskEntry | None:
    document = mongo.get_collection("common_tasks").find_one({"id": entry_id})
    return CommonTaskEntry(**_strip_internal(document)) if document else None


def create_common_task(payload: dict) -> CommonTaskEntry:
    document = {
        "id": f"common-{uuid4().hex[:8]}",
        "site_id": payload["site_id"],
        "task_date": payload["task_date"],
        "category": payload["category"],
        "title": payload["title"],
        "notes": payload["notes"],
        "owner_name": payload["owner_name"],
        "due_date": payload.get("due_date"),
        "status": payload.get("status", "open"),
    }
    mongo.get_collection("common_tasks").insert_one(document)
    return CommonTaskEntry(**document)


def update_common_task(entry_id: str, payload: dict) -> CommonTaskEntry | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    mongo.get_collection("common_tasks").update_one({"id": entry_id}, {"$set": updates})
    return get_common_task_by_id(entry_id)


def clone_common_task(entry_id: str) -> CommonTaskEntry | None:
    entry = get_common_task_by_id(entry_id)
    if entry is None:
        return None
    return create_common_task(
        {
            "site_id": entry.site_id,
            "task_date": _today(),
            "category": entry.category,
            "title": f"{entry.title} (복사본)",
            "notes": entry.notes,
            "owner_name": entry.owner_name,
            "due_date": entry.due_date,
            "status": "open",
        }
    )


def build_statistics_summary(
    site_id: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
) -> dict[str, object]:
    target_site_id = site_id or SEED_SITE_ID
    range_start = date_from or _today()
    range_end = date_to or _today()
    workers_total = mongo.get_collection("workers").count_documents({"site_id": target_site_id})
    attendance_today = mongo.get_collection("attendance_records").count_documents({"site_id": target_site_id, "checked_out_at": None})
    documents_total = mongo.get_collection("documents").count_documents({"site_id": target_site_id})
    documents_pending = mongo.get_collection("documents").count_documents({"site_id": target_site_id, "status": "submitted"})
    today_documents = [
        document
        for document in list_documents(site_id=target_site_id)
        if range_start <= str(document.work_date) <= range_end
    ]
    tbm_docs = [document for document in today_documents if document.document_type == DocumentType.tbm]
    education_docs = [document for document in today_documents if document.document_type == DocumentType.safety_education]
    notice_docs = [document for document in today_documents if document.document_type == DocumentType.hazard_notice]
    tbm_pending = sum(_count_pending_signatures(document, "tbm_signatures") for document in tbm_docs)
    education_pending = sum(_count_pending_signatures(document, "education_records") for document in education_docs)
    notice_pending = sum(_count_pending_acknowledgements(document) for document in notice_docs)
    attendance_trend = []
    for offset in range(6, -1, -1):
        target_day = (_now().date() - timedelta(days=offset)).isoformat()
        count = sum(
            1
            for document in mongo.get_collection("attendance_records").find({"site_id": target_site_id})
            if document.get("checked_in_at") and str(document["checked_in_at"].date()) == target_day
        )
        attendance_trend.append({"date": target_day, "count": count})
    return {
        "workers_total": workers_total,
        "attendance_today": attendance_today,
        "documents_total": documents_total,
        "documents_pending": documents_pending,
        "tbm_signed_rate": round(0 if workers_total == 0 else ((workers_total - tbm_pending) / workers_total) * 100, 1),
        "education_completion_rate": round(
            0 if workers_total == 0 else ((workers_total - education_pending) / workers_total) * 100, 1
        ),
        "notice_ack_rate": round(0 if workers_total == 0 else ((workers_total - notice_pending) / workers_total) * 100, 1),
        "unresolved_hazard_reports": mongo.get_collection("hazard_reports").count_documents(
            {"site_id": target_site_id, "status": {"$in": ["received", "reviewing"]}}
        ),
        "inspection_logs_today": len([document for document in today_documents if document.document_type == DocumentType.safety_inspection_log]),
        "patrol_logs_today": len([document for document in today_documents if document.document_type == DocumentType.patrol_inspection_log]),
        "attendance_trend": attendance_trend,
    }


def build_statistics_grade(site_id: str | None = None, date_from: str | None = None, date_to: str | None = None) -> StatisticsGradeResponse:
    summary = build_statistics_summary(site_id=site_id, date_from=date_from, date_to=date_to)
    inspection_record_rate = min((summary["inspection_logs_today"] + summary["patrol_logs_today"]) * 10, 100)
    penalty = min(summary["unresolved_hazard_reports"] * 5, 20)
    score = (
        (summary["tbm_signed_rate"] * 0.3)
        + (summary["education_completion_rate"] * 0.25)
        + (summary["notice_ack_rate"] * 0.15)
        + (inspection_record_rate * 0.3)
        - penalty
    )
    bounded_score = max(0.0, min(round(score, 1), 100.0))
    grade = "A" if bounded_score >= 90 else "B" if bounded_score >= 75 else "C" if bounded_score >= 60 else "D"
    return StatisticsGradeResponse(
        grade=grade,
        score=bounded_score,
        tbm_signed_rate=float(summary["tbm_signed_rate"]),
        education_completion_rate=float(summary["education_completion_rate"]),
        notice_ack_rate=float(summary["notice_ack_rate"]),
        unresolved_hazard_reports=int(summary["unresolved_hazard_reports"]),
        inspection_record_rate=float(inspection_record_rate),
    )


def list_checklist_templates() -> list[ChecklistTemplateRecord]:
    documents = mongo.get_collection("checklist_templates").find().sort("created_at", -1)
    return [ChecklistTemplateRecord(**_strip_internal(document)) for document in documents]


def create_checklist_template(payload: dict) -> ChecklistTemplateRecord:
    document = {
        "id": f"template-{uuid4().hex[:8]}",
        "title": payload["title"],
        "category": payload["category"],
        "checklist_items": payload["checklist_items"],
        "note": payload.get("note"),
        "site_id": payload.get("site_id"),
        "created_at": _now(),
    }
    mongo.get_collection("checklist_templates").insert_one(document)
    return ChecklistTemplateRecord(**document)


def get_checklist_template_by_id(template_id: str) -> ChecklistTemplateRecord | None:
    document = mongo.get_collection("checklist_templates").find_one({"id": template_id})
    return ChecklistTemplateRecord(**_strip_internal(document)) if document else None


def update_checklist_template(template_id: str, payload: dict) -> ChecklistTemplateRecord | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    mongo.get_collection("checklist_templates").update_one({"id": template_id}, {"$set": updates})
    return get_checklist_template_by_id(template_id)


def list_checklist_executions(site_id: str | None = None) -> list[ChecklistExecutionRecord]:
    query = {"site_id": site_id} if site_id else {}
    documents = mongo.get_collection("checklist_executions").find(query).sort("created_at", -1)
    return [ChecklistExecutionRecord(**_strip_internal(document)) for document in documents]


def get_checklist_execution_by_id(execution_id: str) -> ChecklistExecutionRecord | None:
    document = mongo.get_collection("checklist_executions").find_one({"id": execution_id})
    return ChecklistExecutionRecord(**_strip_internal(document)) if document else None


def create_checklist_execution(payload: dict) -> ChecklistExecutionRecord | None:
    template = get_checklist_template_by_id(payload["template_id"])
    if template is None:
        return None
    document = {
        "id": f"execution-{uuid4().hex[:8]}",
        "title": payload["title"],
        "template_id": template.id,
        "template_title": template.title,
        "site_id": payload["site_id"],
        "work_date": payload["work_date"],
        "inspector_name": payload["inspector_name"],
        "items": payload["items"],
        "summary": payload.get("summary"),
        "created_at": _now(),
    }
    mongo.get_collection("checklist_executions").insert_one(document)
    return ChecklistExecutionRecord(**document)


def update_checklist_execution(execution_id: str, payload: dict) -> ChecklistExecutionRecord | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    mongo.get_collection("checklist_executions").update_one({"id": execution_id}, {"$set": updates})
    return get_checklist_execution_by_id(execution_id)


def list_safety_budget(site_id: str | None = None) -> list[SafetyBudgetItem]:
    query = {"site_id": site_id} if site_id else {}
    documents = mongo.get_collection("safety_budget").find(query).sort("month", -1)
    return [SafetyBudgetItem(**_strip_internal(document)) for document in documents]


def create_safety_budget_item(payload: dict) -> SafetyBudgetItem:
    document = {
        "id": f"budget-{uuid4().hex[:8]}",
        "site_id": payload["site_id"],
        "month": payload["month"],
        "category": payload["category"],
        "status": payload.get("status", "active"),
        "budget_amount": payload["budget_amount"],
        "spent_amount": payload["spent_amount"],
        "note": payload.get("note"),
        "created_at": _now(),
    }
    mongo.get_collection("safety_budget").insert_one(document)
    return SafetyBudgetItem(**document)


def update_safety_budget_item(budget_id: str, payload: dict) -> SafetyBudgetItem | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    mongo.get_collection("safety_budget").update_one({"id": budget_id}, {"$set": updates})
    document = mongo.get_collection("safety_budget").find_one({"id": budget_id})
    return SafetyBudgetItem(**_strip_internal(document)) if document else None


def build_safety_budget_summary(site_id: str | None = None) -> SafetyBudgetSummaryResponse:
    items = list_safety_budget(site_id)
    total_budget = sum(item.budget_amount for item in items)
    total_spent = sum(item.spent_amount for item in items)
    return SafetyBudgetSummaryResponse(
        total_budget=total_budget,
        total_spent=total_spent,
        total_remaining=total_budget - total_spent,
        active_items=sum(1 for item in items if item.status == "active"),
    )


def list_base_documents(site_id: str | None = None) -> list[BaseDocumentRecord]:
    query = {"site_id": site_id} if site_id else {}
    documents = mongo.get_collection("base_documents").find(query).sort("updated_at", -1)
    return [BaseDocumentRecord(**_strip_internal(document)) for document in documents]


def create_base_document(payload: dict) -> BaseDocumentRecord:
    document = {
        "id": f"base-doc-{uuid4().hex[:8]}",
        "site_id": payload["site_id"],
        "title": payload["title"],
        "status": payload["status"],
        "owner_name": payload["owner_name"],
        "note": payload.get("note"),
        "updated_at": _now(),
    }
    mongo.get_collection("base_documents").insert_one(document)
    return BaseDocumentRecord(**document)


def update_base_document(document_id: str, payload: dict) -> BaseDocumentRecord | None:
    updates = {key: value for key, value in payload.items() if value is not None}
    updates["updated_at"] = _now()
    mongo.get_collection("base_documents").update_one({"id": document_id}, {"$set": updates})
    document = mongo.get_collection("base_documents").find_one({"id": document_id})
    return BaseDocumentRecord(**_strip_internal(document)) if document else None


def build_base_document_summary(site_id: str | None = None) -> BaseDocumentSummaryResponse:
    items = list_base_documents(site_id)
    return BaseDocumentSummaryResponse(
        ready=sum(1 for item in items if item.status == "ready"),
        needs_update=sum(1 for item in items if item.status == "needs_update"),
        missing=sum(1 for item in items if item.status == "missing"),
        total=len(items),
    )


def send_document_signature_sms(document_id: str, worker_id: str) -> MessageLog | None:
    worker = _worker_document(worker_id)
    document = get_document_by_id(document_id)
    if worker is None or document is None:
        return None
    session = create_worker_mobile_session(worker_id)
    if session is None:
        return None
    absolute_url = f"{settings.public_base_url.rstrip('/')}{session.entry_url}"
    message_label = "TBM/교육 서명 요청"
    message_body = f"{worker['name']}님, {document.title} 확인 및 서명이 필요합니다.\n{absolute_url}"
    if document.document_type == DocumentType.hazard_notice:
        message_label = "유해·위험 공지 확인 요청"
        message_body = f"{worker['name']}님, {document.title} 확인이 필요합니다.\n{absolute_url}"
    if document.document_type == DocumentType.work_instruction:
        message_label = "작업지시 확인 요청"
        message_body = f"{worker['name']}님, {document.title} 확인이 필요합니다.\n{absolute_url}"
    sms_result = send_sms(
        worker["phone"],
        message_body,
        message_label,
    )
    log = {
        "id": f"message-{uuid4().hex[:8]}",
        "worker_id": worker_id,
        "phone": worker["phone"],
        "message_type": "document_signature"
        if document.document_type in {DocumentType.tbm, DocumentType.safety_education}
        else "document_acknowledgement",
        "status": sms_result["status"],
        "provider_response": sms_result.get("provider_response"),
        "sent_at": _now(),
    }
    mongo.get_collection("message_logs").insert_one(log)
    return _message_log_model(log)


def send_document_signature_sms_bulk(document_id: str) -> list[MessageLog]:
    logs: list[MessageLog] = []
    document = get_document_by_id(document_id)
    if document is None:
        return logs
    records = (
        list_document_signature_records(document_id)
        if document.document_type in {DocumentType.tbm, DocumentType.safety_education}
        else list_document_acknowledgement_records(document_id)
    )
    for record in records:
        if record.status == "pending":
            sent = send_document_signature_sms(document_id, record.worker_id)
            if sent:
                logs.append(sent)
    return logs


def issue_document_signature_sessions(document_id: str) -> list[WorkerMobileSession]:
    sessions: list[WorkerMobileSession] = []
    document = get_document_by_id(document_id)
    if document is None:
        return sessions
    records = (
        list_document_signature_records(document_id)
        if document.document_type in {DocumentType.tbm, DocumentType.safety_education}
        else list_document_acknowledgement_records(document_id)
    )
    for record in records:
        if record.status == "pending":
            session = create_worker_mobile_session(record.worker_id)
            if session:
                sessions.append(session)
    return sessions


def create_hazard_report(worker_id: str, title: str, description: str, photo_urls: list[str]) -> HazardReport | None:
    worker = mongo.get_collection("workers").find_one({"id": worker_id})
    if worker is None:
        return None
    report = {
        "id": f"hazard-{uuid4().hex[:8]}",
        "worker_id": worker_id,
        "worker_name": worker["name"],
        "site_id": worker["site_id"],
        "title": title,
        "description": description,
        "photo_urls": photo_urls,
        "status": "received",
        "created_at": _now(),
        "review_note": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "resolved_at": None,
    }
    mongo.get_collection("hazard_reports").insert_one(report)
    return _hazard_report_from_document(report)
