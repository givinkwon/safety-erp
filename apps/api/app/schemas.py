from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class Role(str, Enum):
    super_admin = "super_admin"
    company_admin = "company_admin"
    site_manager = "site_manager"
    safety_manager = "safety_manager"
    partner_manager = "partner_manager"
    worker = "worker"


class DocumentStatus(str, Enum):
    draft = "draft"
    submitted = "submitted"
    approved = "approved"
    rejected = "rejected"


class DocumentType(str, Enum):
    tbm = "tbm"
    risk_assessment = "risk_assessment"
    work_permit = "work_permit"
    work_plan = "work_plan"
    inspection_log = "inspection_log"
    hazard_notice = "hazard_notice"
    safety_education = "safety_education"
    safety_work_log = "safety_work_log"
    safety_inspection_log = "safety_inspection_log"
    patrol_inspection_log = "patrol_inspection_log"
    work_instruction = "work_instruction"
    checklist = "checklist"


class Company(BaseModel):
    id: str
    name: str


class Site(BaseModel):
    id: str
    company_id: str
    name: str
    location: str
    status: str


class User(BaseModel):
    id: str
    name: str
    email: str
    role: Role
    company_id: str
    site_ids: list[str]


class PartnerCompany(BaseModel):
    id: str
    site_id: str
    name: str


class WorkerProfile(BaseModel):
    id: str
    site_id: str
    name: str
    phone: str
    trade: str
    company: str
    role_label: str
    first_visit_at: date
    education_completed: bool
    attendance_today: bool
    today_checked_in_at: datetime | None = None
    today_checked_out_at: datetime | None = None
    mobile_access_enabled: bool = True
    phone_verified_at: datetime | None = None
    today_check_in_source: str | None = None
    tbm_signed_today: bool = False
    education_signed_today: bool = False
    hazard_report_open_count: int = 0
    active_entry_session_id: str | None = None
    active_entry_url: str | None = None
    active_entry_expires_at: datetime | None = None


class AttendanceRecord(BaseModel):
    id: str
    worker_id: str
    site_id: str
    checked_in_at: datetime | None = None
    checked_out_at: datetime | None = None
    source: str = "admin"


class SafetyDocument(BaseModel):
    id: str
    site_id: str
    document_type: DocumentType
    title: str
    status: DocumentStatus
    author_id: str
    author_name: str
    approved_by: str | None = None
    partner_company_id: str | None = None
    partner_company: str | None = None
    work_date: date
    summary: str
    payload: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime | None = None
    submitted_at: datetime | None = None
    approved_at: datetime | None = None


class ApprovalRequest(BaseModel):
    id: str
    document_id: str
    title: str
    document_type: DocumentType
    requester_id: str | None = None
    requester_name: str
    reviewer_id: str | None = None
    reviewer_name: str | None = None
    requested_at: datetime
    status: DocumentStatus
    decision_note: str | None = None


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    user: User


class AuthenticatedUserResponse(BaseModel):
    user: User


class Announcement(BaseModel):
    id: str
    title: str
    scope: str
    created_at: datetime


class DashboardStats(BaseModel):
    today_workers: int
    pending_approvals: int
    draft_documents: int
    hazard_alerts: int
    unacknowledged_notices: int = 0
    unsigned_tbm: int = 0
    incomplete_education: int = 0


class DashboardTask(BaseModel):
    team: str
    summary: str
    zone: str
    risk_level: str


class DashboardResponse(BaseModel):
    site: Site
    stats: DashboardStats
    recent_announcements: list[Announcement]
    today_tasks: list[DashboardTask]


class WorkerRegistrationRequest(BaseModel):
    name: str
    phone: str
    trade: str
    company: str


class AttendanceActionRequest(BaseModel):
    worker_id: str


class ApprovalActionResponse(BaseModel):
    id: str
    status: DocumentStatus


class PartnerCompaniesResponse(BaseModel):
    items: list[PartnerCompany]


class TbmPayload(BaseModel):
    work_summary: str
    work_zone: str
    workforce_count: int = Field(ge=1)
    key_hazards: list[str]
    education_notes: str
    signature_targets: list[str]


class RiskAssessmentPayload(BaseModel):
    trade: str
    work_type: str
    work_area: str
    assessment_period: str
    risk_items: list[str]
    mitigation_measures: list[str]


class WorkPermitPayload(BaseModel):
    work_name: str
    work_zone: str
    work_time: str
    high_risk_work: bool
    control_measures: list[str]
    approver_name: str


class HazardNoticePayload(BaseModel):
    work_zone: str
    hazard_factors: list[str]
    action_items: list[str]
    target_companies: list[str]


class SafetyEducationPayload(BaseModel):
    education_category: str
    education_content: str
    instructor_name: str
    target_companies: list[str]


class SafetyWorkLogPayload(BaseModel):
    main_tasks: str
    issue_notes: str
    action_notes: str
    handover_notes: str


class SafetyInspectionLogPayload(BaseModel):
    inspection_zone: str
    checklist_items: list[str]
    issues_found: list[str]
    action_taken: str
    photo_urls: list[str] = Field(default_factory=list)


class PatrolInspectionLogPayload(BaseModel):
    patrol_zone: str
    findings: list[str]
    improvement_actions: list[str]
    follow_up_required: bool = False


class WorkPlanPayload(BaseModel):
    work_name: str
    trade: str
    work_period: str
    workforce_count: int = Field(ge=1)
    equipment: list[str]
    hazards: list[str]
    safety_measures: list[str]


class WorkInstructionPayload(BaseModel):
    instruction_details: str
    process_name: str
    partner_company_name: str
    supervisor_name: str
    delivery_date: str
    acknowledgement_targets: list[str]


class ChecklistPayload(BaseModel):
    template_name: str
    checklist_items: list[str]
    inspection_result: str
    action_notes: str


class DocumentCreateBase(BaseModel):
    title: str
    site_id: str
    partner_company_id: str | None = None
    work_date: date
    summary: str


class TbmDocumentCreateRequest(DocumentCreateBase):
    payload: TbmPayload


class RiskAssessmentDocumentCreateRequest(DocumentCreateBase):
    payload: RiskAssessmentPayload


class WorkPermitDocumentCreateRequest(DocumentCreateBase):
    payload: WorkPermitPayload


class HazardNoticeDocumentCreateRequest(DocumentCreateBase):
    payload: HazardNoticePayload


class SafetyEducationDocumentCreateRequest(DocumentCreateBase):
    payload: SafetyEducationPayload


class SafetyWorkLogDocumentCreateRequest(DocumentCreateBase):
    payload: SafetyWorkLogPayload


class SafetyInspectionLogDocumentCreateRequest(DocumentCreateBase):
    payload: SafetyInspectionLogPayload


class PatrolInspectionLogDocumentCreateRequest(DocumentCreateBase):
    payload: PatrolInspectionLogPayload


class WorkPlanDocumentCreateRequest(DocumentCreateBase):
    payload: WorkPlanPayload


class WorkInstructionDocumentCreateRequest(DocumentCreateBase):
    payload: WorkInstructionPayload


class ChecklistDocumentCreateRequest(DocumentCreateBase):
    payload: ChecklistPayload


class DocumentUpdateRequest(BaseModel):
    title: str | None = None
    partner_company_id: str | None = None
    work_date: date | None = None
    summary: str | None = None
    payload: dict[str, Any] | None = None


class ApprovalDecisionRequest(BaseModel):
    decision_note: str | None = None


class TbmDraftRequest(BaseModel):
    site_name: str
    work_summary: str
    workforce_count: int = Field(ge=1)


class TbmDraftResponse(BaseModel):
    title: str
    agenda: list[str]
    cautions: list[str]


class DocumentHistoryItem(BaseModel):
    id: str
    title: str
    document_type: DocumentType
    site_id: str
    site_name: str | None = None
    partner_company_id: str | None = None
    partner_company: str | None = None
    status: DocumentStatus
    work_date: date
    summary: str
    payload: dict[str, Any] = Field(default_factory=dict)
    payload_preview: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime | None = None


class DocumentAIDraftRequest(BaseModel):
    site_id: str
    partner_company_id: str | None = None
    work_date: date | None = None
    title: str | None = None
    summary: str | None = None
    payload: dict[str, Any] = Field(default_factory=dict)
    source_document_id: str | None = None


class DocumentAIDraftResponse(BaseModel):
    title: str
    summary: str
    payload: dict[str, Any] = Field(default_factory=dict)
    source_documents: list[DocumentHistoryItem] = Field(default_factory=list)
    generation_note: str


class DocumentSectionRequest(BaseModel):
    source_document_id: str
    sections: list[str]


class DocumentSectionSuggestion(BaseModel):
    section: str
    field_names: list[str]
    values: dict[str, Any] = Field(default_factory=dict)
    source_document_id: str


class RiskSuggestionRequest(BaseModel):
    trade: str
    work_type: str
    location: str


class RiskSuggestionResponse(BaseModel):
    items: list[str]


class DailySummaryRequest(BaseModel):
    previous_notes: list[str]


class DailySummaryResponse(BaseModel):
    summary: str


class MobileAuthRequest(BaseModel):
    phone: str


class MobileAuthChallenge(BaseModel):
    challenge_token: str
    worker_name: str
    site_name: str
    verification_hint: str


class MobileAuthVerifyRequest(BaseModel):
    challenge_token: str
    verification_code: str


class MobileAuthVerifyResponse(BaseModel):
    access_token: str
    worker_id: str
    worker_name: str


class MobileWorkerIdentity(BaseModel):
    worker_id: str
    worker_name: str
    company: str
    trade: str
    site_id: str
    site_name: str
    attendance_today: bool
    today_checked_in_at: datetime | None = None
    today_checked_out_at: datetime | None = None
    education_signed_today: bool
    tbm_signed_today: bool


class MobileNotice(BaseModel):
    id: str
    title: str
    scope: str
    created_at: datetime
    document_id: str | None = None
    document_type: str | None = None
    acknowledged: bool = True
    requires_acknowledgement: bool = False


class MobilePendingItem(BaseModel):
    document_id: str
    title: str
    document_type: str


class MobileTodayBrief(BaseModel):
    summary: str
    check_in_allowed: bool
    reasons_blocking: list[str]
    today_tbm_id: str | None = None
    today_education_id: str | None = None
    pending_acknowledgements: list[MobilePendingItem] = Field(default_factory=list)
    pending_signatures: list[MobilePendingItem] = Field(default_factory=list)


class MobileSignRequest(BaseModel):
    document_id: str
    signature_name: str
    signature_data_url: str
    note: str | None = None


class MobileSignResponse(BaseModel):
    success: bool
    signed_at: datetime
    signature_url: str | None = None


class MobileDocumentAcknowledgementRequest(BaseModel):
    document_id: str


class DocumentSignatureRecord(BaseModel):
    id: str
    worker_id: str
    worker_name: str
    company: str
    trade: str
    document_id: str
    document_type: str
    signed_at: datetime | None = None
    signature_name: str | None = None
    note: str | None = None
    signature_url: str | None = None
    status: str
    active_entry_url: str | None = None
    active_entry_expires_at: datetime | None = None


class DocumentAcknowledgementRecord(BaseModel):
    id: str
    worker_id: str
    worker_name: str
    company: str
    trade: str
    document_id: str
    acknowledged_at: datetime | None = None
    status: str
    active_entry_url: str | None = None
    active_entry_expires_at: datetime | None = None


class DeliverySummaryResponse(BaseModel):
    eligible_count: int
    completed_count: int
    pending_count: int
    completion_rate: float


class DocumentBoardItem(SafetyDocument):
    delivery_summary: DeliverySummaryResponse | None = None


class WorkerMobileSession(BaseModel):
    id: str
    worker_id: str
    site_id: str
    entry_token: str
    entry_url: str
    status: str
    expires_at: datetime
    issued_at: datetime
    used_at: datetime | None = None


class WorkerMobileSessionIssueResponse(BaseModel):
    session: WorkerMobileSession
    sms_status: str | None = None


class WorkerMobileEntryRequest(BaseModel):
    entry_token: str


class MessageLog(BaseModel):
    id: str
    worker_id: str
    phone: str
    message_type: str
    status: str
    provider_response: str | None = None
    sent_at: datetime


class PPEIssueRecord(BaseModel):
    id: str
    worker_id: str
    worker_name: str
    item_name: str
    quantity: int
    issue_date: date
    issuer_name: str
    note: str | None = None


class PPEIssueCreateRequest(BaseModel):
    worker_id: str
    item_name: str
    quantity: int = Field(ge=1)
    issue_date: date
    issuer_name: str
    note: str | None = None


class SpecialPermissionRecord(BaseModel):
    id: str
    worker_id: str
    worker_name: str
    permission_type: str
    starts_on: date
    ends_on: date
    approval_status: str
    note: str | None = None


class SpecialPermissionCreateRequest(BaseModel):
    worker_id: str
    permission_type: str
    starts_on: date
    ends_on: date
    approval_status: str
    note: str | None = None


class WorkJournalEntry(BaseModel):
    id: str
    site_id: str
    work_date: date
    trade: str
    workforce_count: int
    zone: str = ""
    partner_company: str = ""
    equipment: str
    work_details: str = ""
    hazard_notes: str = ""
    special_notes: str = ""
    issue_notes: str
    action_notes: str


class WorkJournalCreateRequest(BaseModel):
    site_id: str
    work_date: date
    trade: str
    workforce_count: int = Field(ge=0)
    zone: str = ""
    partner_company: str = ""
    equipment: str
    work_details: str = ""
    hazard_notes: str = ""
    special_notes: str = ""
    issue_notes: str
    action_notes: str


class WorkJournalUpdateRequest(BaseModel):
    work_date: date | None = None
    trade: str | None = None
    workforce_count: int | None = None
    zone: str | None = None
    partner_company: str | None = None
    equipment: str | None = None
    work_details: str | None = None
    hazard_notes: str | None = None
    special_notes: str | None = None
    issue_notes: str | None = None
    action_notes: str | None = None


class CommonTaskEntry(BaseModel):
    id: str
    site_id: str
    task_date: date
    category: str
    title: str
    notes: str
    owner_name: str
    due_date: date | None = None
    status: str = "open"


class CommonTaskCreateRequest(BaseModel):
    site_id: str
    task_date: date
    category: str
    title: str
    notes: str
    owner_name: str
    due_date: date | None = None
    status: str = "open"


class CommonTaskUpdateRequest(BaseModel):
    task_date: date | None = None
    category: str | None = None
    title: str | None = None
    notes: str | None = None
    owner_name: str | None = None
    due_date: date | None = None
    status: str | None = None


class WorkerActivityEntry(BaseModel):
    label: str
    value: str
    recorded_at: datetime
    category: str


class WorkerActivityResponse(BaseModel):
    worker: WorkerProfile
    attendance: list[WorkerActivityEntry]
    ppe_issues: list[PPEIssueRecord]
    permissions: list[SpecialPermissionRecord]
    hazard_reports: list[HazardReport]
    messages: list[MessageLog]


class MessageSendRequest(BaseModel):
    worker_ids: list[str]
    message_type: str
    body: str | None = None


class ChecklistTemplateRecord(BaseModel):
    id: str
    title: str
    category: str
    checklist_items: list[str]
    note: str | None = None
    site_id: str | None = None
    created_at: datetime


class ChecklistTemplateCreateRequest(BaseModel):
    title: str
    category: str
    checklist_items: list[str]
    note: str | None = None
    site_id: str | None = None


class ChecklistExecutionItem(BaseModel):
    label: str
    status: str
    note: str | None = None
    action_note: str | None = None
    photo_urls: list[str] = Field(default_factory=list)


class ChecklistExecutionRecord(BaseModel):
    id: str
    title: str
    template_id: str
    template_title: str
    site_id: str
    work_date: date
    inspector_name: str
    items: list[ChecklistExecutionItem]
    summary: str | None = None
    created_at: datetime


class ChecklistExecutionCreateRequest(BaseModel):
    title: str
    template_id: str
    site_id: str
    work_date: date
    inspector_name: str
    items: list[ChecklistExecutionItem]
    summary: str | None = None


class ChecklistTemplateUpdateRequest(BaseModel):
    title: str | None = None
    category: str | None = None
    checklist_items: list[str] | None = None
    note: str | None = None


class ChecklistExecutionUpdateRequest(BaseModel):
    title: str | None = None
    work_date: date | None = None
    inspector_name: str | None = None
    items: list[ChecklistExecutionItem] | None = None
    summary: str | None = None


class SafetyBudgetItem(BaseModel):
    id: str
    site_id: str
    month: str
    category: str
    status: str = "active"
    budget_amount: int
    spent_amount: int
    note: str | None = None
    created_at: datetime


class SafetyBudgetCreateRequest(BaseModel):
    site_id: str
    month: str
    category: str
    status: str = "active"
    budget_amount: int
    spent_amount: int
    note: str | None = None


class SafetyBudgetUpdateRequest(BaseModel):
    month: str | None = None
    category: str | None = None
    status: str | None = None
    budget_amount: int | None = None
    spent_amount: int | None = None
    note: str | None = None


class SafetyBudgetSummaryResponse(BaseModel):
    total_budget: int
    total_spent: int
    total_remaining: int
    active_items: int


class BaseDocumentRecord(BaseModel):
    id: str
    site_id: str
    title: str
    status: str
    owner_name: str
    updated_at: datetime
    note: str | None = None


class BaseDocumentCreateRequest(BaseModel):
    site_id: str
    title: str
    status: str
    owner_name: str
    note: str | None = None


class BaseDocumentUpdateRequest(BaseModel):
    title: str | None = None
    status: str | None = None
    owner_name: str | None = None
    note: str | None = None


class BaseDocumentSummaryResponse(BaseModel):
    ready: int
    needs_update: int
    missing: int
    total: int


class StatisticsGradeResponse(BaseModel):
    grade: str
    score: float
    tbm_signed_rate: float
    education_completion_rate: float
    notice_ack_rate: float
    unresolved_hazard_reports: int
    inspection_record_rate: float


class HazardReportCreateRequest(BaseModel):
    title: str
    description: str
    photo_urls: list[str] = Field(default_factory=list)


class HazardReport(BaseModel):
    id: str
    worker_id: str
    worker_name: str
    site_id: str
    title: str
    description: str
    photo_urls: list[str]
    status: str
    created_at: datetime
    review_note: str | None = None
    reviewed_by: str | None = None
    reviewed_at: datetime | None = None
    resolved_at: datetime | None = None


class HazardReportUpdateRequest(BaseModel):
    status: str
    review_note: str | None = None


class MobileWorkerView(BaseModel):
    worker_name: str
    site_name: str
    today_brief: str
    education_title: str
    check_in_status: str
    notices: list[str]
