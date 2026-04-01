export type DocumentStatus = "draft" | "submitted" | "approved" | "rejected";
export type DocumentType =
  | "tbm"
  | "risk_assessment"
  | "work_permit"
  | "work_plan"
  | "inspection_log"
  | "hazard_notice"
  | "safety_education"
  | "safety_work_log"
  | "safety_inspection_log"
  | "patrol_inspection_log"
  | "work_instruction"
  | "checklist";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  company_id: string;
  site_ids: string[];
}

export interface Site {
  id: string;
  company_id: string;
  name: string;
  location: string;
  status: string;
}

export interface PartnerCompany {
  id: string;
  site_id: string;
  name: string;
}

export interface DashboardResponse {
  site: Site;
  stats: {
    today_workers: number;
    pending_approvals: number;
    draft_documents: number;
    hazard_alerts: number;
    unacknowledged_notices: number;
    unsigned_tbm: number;
    incomplete_education: number;
  };
  recent_announcements: Array<{
    id: string;
    title: string;
    scope: string;
    created_at: string;
  }>;
  today_tasks: Array<{
    team: string;
    summary: string;
    zone: string;
    risk_level: string;
  }>;
}

export interface SafetyDocument {
  id: string;
  site_id: string;
  document_type: DocumentType;
  title: string;
  status: DocumentStatus;
  author_id: string;
  author_name: string;
  approved_by?: string | null;
  partner_company_id?: string | null;
  partner_company?: string | null;
  work_date: string;
  summary: string;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at?: string | null;
  submitted_at?: string | null;
  approved_at?: string | null;
}

export interface DocumentHistoryItem {
  id: string;
  title: string;
  document_type: DocumentType;
  site_id: string;
  site_name?: string | null;
  partner_company_id?: string | null;
  partner_company?: string | null;
  status: DocumentStatus;
  work_date: string;
  summary: string;
  payload: Record<string, unknown>;
  payload_preview: Record<string, unknown>;
  created_at: string;
  updated_at?: string | null;
}

export interface DocumentAIDraftResponse {
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  source_documents: DocumentHistoryItem[];
  generation_note: string;
}

export interface DocumentSectionSuggestion {
  section: string;
  field_names: string[];
  values: Record<string, unknown>;
  source_document_id: string;
}

export interface DocumentBoardItem extends SafetyDocument {
  delivery_summary?: DeliverySummary | null;
}

export interface ApprovalRequest {
  id: string;
  document_id: string;
  title: string;
  document_type: DocumentType;
  requester_name: string;
  reviewer_name?: string | null;
  requested_at: string;
  status: DocumentStatus;
  decision_note?: string | null;
}

export interface WorkerProfile {
  id: string;
  site_id: string;
  name: string;
  phone: string;
  trade: string;
  company: string;
  role_label: string;
  first_visit_at: string;
  education_completed: boolean;
  attendance_today: boolean;
  today_checked_in_at?: string | null;
  today_checked_out_at?: string | null;
  mobile_access_enabled: boolean;
  phone_verified_at?: string | null;
  today_check_in_source?: string | null;
  tbm_signed_today: boolean;
  education_signed_today: boolean;
  hazard_report_open_count: number;
  active_entry_session_id?: string | null;
  active_entry_url?: string | null;
  active_entry_expires_at?: string | null;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface AuthenticatedUserResponse {
  user: User;
}

export interface MobileWorkerView {
  worker_name: string;
  site_name: string;
  today_brief: string;
  education_title: string;
  check_in_status: string;
  notices: string[];
}

export interface MobileAuthChallenge {
  challenge_token: string;
  worker_name: string;
  site_name: string;
  verification_hint: string;
}

export interface MobileAuthVerifyResponse {
  access_token: string;
  worker_id: string;
  worker_name: string;
}

export interface MobileWorkerIdentity {
  worker_id: string;
  worker_name: string;
  company: string;
  trade: string;
  site_id: string;
  site_name: string;
  attendance_today: boolean;
  today_checked_in_at?: string | null;
  today_checked_out_at?: string | null;
  education_signed_today: boolean;
  tbm_signed_today: boolean;
}

export interface AttendanceRecord {
  id: string;
  worker_id: string;
  site_id: string;
  checked_in_at?: string | null;
  checked_out_at?: string | null;
  source: string;
}

export interface MobileTodayBrief {
  summary: string;
  check_in_allowed: boolean;
  reasons_blocking: string[];
  today_tbm_id?: string | null;
  today_education_id?: string | null;
  pending_acknowledgements: Array<{
    document_id: string;
    title: string;
    document_type: string;
  }>;
  pending_signatures: Array<{
    document_id: string;
    title: string;
    document_type: string;
  }>;
}

export interface MobileNotice {
  id: string;
  title: string;
  scope: string;
  created_at: string;
  document_id?: string | null;
  document_type?: string | null;
  acknowledged: boolean;
  requires_acknowledgement: boolean;
}

export interface MobileSignResponse {
  success: boolean;
  signed_at: string;
  signature_url?: string | null;
}

export interface HazardReport {
  id: string;
  worker_id: string;
  worker_name: string;
  site_id: string;
  title: string;
  description: string;
  photo_urls: string[];
  status: string;
  created_at: string;
  review_note?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  resolved_at?: string | null;
}

export interface WorkerMobileSession {
  id: string;
  worker_id: string;
  site_id: string;
  entry_token: string;
  entry_url: string;
  status: string;
  expires_at: string;
  issued_at: string;
  used_at?: string | null;
}

export interface WorkerMobileSessionIssueResponse {
  session: WorkerMobileSession;
  sms_status?: string | null;
}

export interface MessageLog {
  id: string;
  worker_id: string;
  phone: string;
  message_type: string;
  status: string;
  provider_response?: string | null;
  sent_at: string;
}

export interface DocumentSignatureRecord {
  id: string;
  worker_id: string;
  worker_name: string;
  company: string;
  trade: string;
  document_id: string;
  document_type: string;
  signed_at?: string | null;
  signature_name?: string | null;
  note?: string | null;
  signature_url?: string | null;
  status: string;
  active_entry_url?: string | null;
  active_entry_expires_at?: string | null;
}

export interface DocumentAcknowledgementRecord {
  id: string;
  worker_id: string;
  worker_name: string;
  company: string;
  trade: string;
  document_id: string;
  acknowledged_at?: string | null;
  status: string;
  active_entry_url?: string | null;
  active_entry_expires_at?: string | null;
}

export interface DeliverySummary {
  eligible_count: number;
  completed_count: number;
  pending_count: number;
  completion_rate: number;
}

export interface PPEIssueRecord {
  id: string;
  worker_id: string;
  worker_name: string;
  item_name: string;
  quantity: number;
  issue_date: string;
  issuer_name: string;
  note?: string | null;
}

export interface SpecialPermissionRecord {
  id: string;
  worker_id: string;
  worker_name: string;
  permission_type: string;
  starts_on: string;
  ends_on: string;
  approval_status: string;
  note?: string | null;
}

export interface WorkJournalEntry {
  id: string;
  site_id: string;
  work_date: string;
  trade: string;
  zone?: string | null;
  workforce_count: number;
  equipment: string;
  partner_company?: string | null;
  work_details?: string | null;
  hazard_notes?: string | null;
  issue_notes: string;
  special_notes?: string | null;
  action_notes: string;
}

export interface CommonTaskEntry {
  id: string;
  site_id: string;
  task_date: string;
  category: string;
  title: string;
  notes: string;
  owner_name: string;
  due_date?: string | null;
  status?: string | null;
}

export interface StatisticsSummary {
  workers_total: number;
  attendance_today: number;
  documents_total: number;
  documents_pending: number;
  tbm_signed_rate: number;
  education_completion_rate: number;
  notice_ack_rate: number;
  unresolved_hazard_reports: number;
  inspection_logs_today: number;
  patrol_logs_today: number;
  attendance_trend: Array<{ date: string; count: number }>;
}

export interface WorkerActivityEntry {
  label: string;
  value: string;
  recorded_at: string;
  category: string;
}

export interface WorkerActivityResponse {
  worker: WorkerProfile;
  attendance: WorkerActivityEntry[];
  ppe_issues: PPEIssueRecord[];
  permissions: SpecialPermissionRecord[];
  hazard_reports: HazardReport[];
  messages: MessageLog[];
}

export interface ChecklistTemplateRecord {
  id: string;
  site_id: string;
  title: string;
  category: string;
  checklist_items: string[];
  note?: string | null;
  created_at: string;
}

export interface ChecklistExecutionItem {
  label: string;
  status: "ok" | "n/a" | "issue";
  note?: string | null;
  action_note?: string | null;
  photo_urls: string[];
}

export interface ChecklistExecutionRecord {
  id: string;
  site_id: string;
  template_id: string;
  template_title: string;
  title: string;
  work_date: string;
  inspector_name: string;
  items: ChecklistExecutionItem[];
  summary?: string | null;
  created_at: string;
}

export interface SafetyBudgetItem {
  id: string;
  site_id: string;
  month: string;
  category: string;
  status: string;
  budget_amount: number;
  spent_amount: number;
  note?: string | null;
  created_at: string;
}

export interface SafetyBudgetSummary {
  total_budget: number;
  total_spent: number;
  total_remaining: number;
  active_items: number;
}

export interface BaseDocumentRecord {
  id: string;
  site_id: string;
  title: string;
  status: string;
  updated_at: string;
  owner_name: string;
  note?: string | null;
}

export interface StatisticsGradeResponse {
  grade: string;
  score: number;
  tbm_signed_rate: number;
  education_completion_rate: number;
  notice_ack_rate: number;
  unresolved_hazard_reports: number;
  inspection_record_rate: number;
}

export interface BaseDocumentSummary {
  ready: number;
  needs_update: number;
  missing: number;
  total: number;
}
