import "server-only";

import type {
  ApprovalRequest,
  AttendanceRecord,
  AuthenticatedUserResponse,
  BaseDocumentRecord,
  BaseDocumentSummary,
  ChecklistExecutionRecord,
  ChecklistTemplateRecord,
  CommonTaskEntry,
  DashboardResponse,
  DeliverySummary,
  DocumentBoardItem,
  DocumentAcknowledgementRecord,
  DocumentSignatureRecord,
  HazardReport,
  LoginResponse,
  MessageLog,
  MobileAuthChallenge,
  MobileAuthVerifyResponse,
  MobileNotice,
  MobileSignResponse,
  MobileTodayBrief,
  MobileWorkerIdentity,
  MobileWorkerView,
  PartnerCompany,
  PPEIssueRecord,
  SafetyDocument,
  SafetyBudgetItem,
  SafetyBudgetSummary,
  Site,
  SpecialPermissionRecord,
  StatisticsGradeResponse,
  StatisticsSummary,
  WorkJournalEntry,
  WorkerActivityResponse,
  WorkerMobileSession,
  WorkerMobileSessionIssueResponse,
  WorkerProfile
} from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

type RequestOptions = {
  method?: string;
  token?: string;
  body?: unknown;
  cache?: RequestCache;
};

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    cache: options.cache ?? "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const payload = (await response.json()) as { detail?: string };
      detail = payload.detail ?? detail;
    } catch {
      detail = response.statusText || detail;
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function login(email: string, password: string) {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password }
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<AuthenticatedUserResponse>("/api/auth/me", { token });
}

export function getDashboard(token: string) {
  return apiRequest<DashboardResponse>("/api/sites/current/dashboard", { token });
}

export function getSites(token: string) {
  return apiRequest<Site[]>("/api/sites", { token });
}

export async function getPartners(token: string, siteId: string) {
  const response = await apiRequest<{ items: PartnerCompany[] }>(`/api/sites/${siteId}/partners`, { token });
  return response.items;
}

export function getSafetyDocuments(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<SafetyDocument[]>(`/api/safety-documents${query ? `?${query}` : ""}`, { token });
}

export function getSafetyDocumentBoard(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<DocumentBoardItem[]>(`/api/safety-documents/board?${query}`, { token });
}

export function getSafetyDocument(token: string, documentId: string) {
  return apiRequest<SafetyDocument>(`/api/safety-documents/${documentId}`, { token });
}

export function getDocumentSignatures(token: string, documentId: string) {
  return apiRequest<DocumentSignatureRecord[]>(`/api/safety-documents/${documentId}/signatures`, { token });
}

export function getDocumentAcknowledgements(token: string, documentId: string) {
  return apiRequest<DocumentAcknowledgementRecord[]>(`/api/safety-documents/${documentId}/acknowledgements`, { token });
}

export function getDocumentDeliverySummary(token: string, documentId: string) {
  return apiRequest<DeliverySummary>(`/api/safety-documents/${documentId}/delivery-summary`, { token });
}

export function issueDocumentSignatureSessions(token: string, documentId: string) {
  return apiRequest<WorkerMobileSession[]>(`/api/safety-documents/${documentId}/signatures/issue`, {
    method: "POST",
    token
  });
}

export function sendDocumentSignatureRequests(token: string, documentId: string) {
  return apiRequest<MessageLog[]>(`/api/safety-documents/${documentId}/signatures/send`, {
    method: "POST",
    token
  });
}

export function sendSingleDocumentSignatureRequest(token: string, documentId: string, workerId: string) {
  return apiRequest<MessageLog>(`/api/safety-documents/${documentId}/signatures/${workerId}/send`, {
    method: "POST",
    token
  });
}

export function createTbmDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/tbm", { method: "POST", token, body });
}

export function createRiskAssessmentDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/risk-assessments", {
    method: "POST",
    token,
    body
  });
}

export function createWorkPermitDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/work-permits", {
    method: "POST",
    token,
    body
  });
}

export function createHazardNoticeDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/hazard-notices", { method: "POST", token, body });
}

export function createSafetyEducationDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/safety-educations", { method: "POST", token, body });
}

export function createSafetyWorkLogDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/safety-work-logs", { method: "POST", token, body });
}

export function createSafetyInspectionLogDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/safety-inspection-logs", { method: "POST", token, body });
}

export function createPatrolInspectionLogDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/patrol-inspection-logs", { method: "POST", token, body });
}

export function createWorkPlanDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/work-plans", { method: "POST", token, body });
}

export function createWorkInstructionDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/work-instructions", { method: "POST", token, body });
}

export function createChecklistDocument(token: string, body: unknown) {
  return apiRequest<SafetyDocument>("/api/safety-documents/checklists", { method: "POST", token, body });
}

export function updateSafetyDocument(token: string, documentId: string, body: unknown) {
  return apiRequest<SafetyDocument>(`/api/safety-documents/${documentId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function getApprovals(token: string) {
  return apiRequest<ApprovalRequest[]>("/api/approvals", { token });
}

export function submitDocument(token: string, documentId: string) {
  return apiRequest<{ id: string; status: string }>(`/api/approvals/${documentId}/submit`, {
    method: "POST",
    token
  });
}

export function approveDocument(token: string, approvalId: string, decisionNote?: string) {
  return apiRequest<{ id: string; status: string }>(`/api/approvals/${approvalId}/approve`, {
    method: "POST",
    token,
    body: { decision_note: decisionNote ?? null }
  });
}

export function rejectDocument(token: string, approvalId: string, decisionNote?: string) {
  return apiRequest<{ id: string; status: string }>(`/api/approvals/${approvalId}/reject`, {
    method: "POST",
    token,
    body: { decision_note: decisionNote ?? null }
  });
}

export function getWorkers(token: string) {
  return apiRequest<WorkerProfile[]>("/api/workers", { token });
}

export function getWorker(token: string, workerId: string) {
  return apiRequest<WorkerProfile>(`/api/workers/${workerId}`, { token });
}

export function getWorkerActivity(token: string, workerId: string) {
  return apiRequest<WorkerActivityResponse>(`/api/workers/${workerId}/activity`, { token });
}

export function getPpeIssues(token: string) {
  return apiRequest<PPEIssueRecord[]>("/api/site-operations/ppe-issues", { token });
}

export function createPpeIssue(token: string, body: unknown) {
  return apiRequest<PPEIssueRecord>("/api/site-operations/ppe-issues", { method: "POST", token, body });
}

export function getSpecialPermissions(token: string) {
  return apiRequest<SpecialPermissionRecord[]>("/api/site-operations/special-permissions", { token });
}

export function createSpecialPermission(token: string, body: unknown) {
  return apiRequest<SpecialPermissionRecord>("/api/site-operations/special-permissions", {
    method: "POST",
    token,
    body
  });
}

export function getWorkJournals(token: string, siteId?: string) {
  return apiRequest<WorkJournalEntry[]>(`/api/site-operations/work-journals${siteId ? `?site_id=${siteId}` : ""}`, {
    token
  });
}

export function getWorkJournalsFiltered(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<WorkJournalEntry[]>(`/api/site-operations/work-journals${query ? `?${query}` : ""}`, { token });
}

export function createWorkJournal(token: string, body: unknown) {
  return apiRequest<WorkJournalEntry>("/api/site-operations/work-journals", { method: "POST", token, body });
}

export function getWorkJournal(token: string, entryId: string) {
  return apiRequest<WorkJournalEntry>(`/api/site-operations/work-journals/${entryId}`, { token });
}

export function updateWorkJournal(token: string, entryId: string, body: unknown) {
  return apiRequest<WorkJournalEntry>(`/api/site-operations/work-journals/${entryId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function cloneWorkJournal(token: string, entryId: string) {
  return apiRequest<WorkJournalEntry>(`/api/site-operations/work-journals/${entryId}/clone`, {
    method: "POST",
    token
  });
}

export function getCommonTasks(token: string, siteId?: string) {
  return apiRequest<CommonTaskEntry[]>(`/api/site-operations/common-tasks${siteId ? `?site_id=${siteId}` : ""}`, {
    token
  });
}

export function getCommonTasksFiltered(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<CommonTaskEntry[]>(`/api/site-operations/common-tasks${query ? `?${query}` : ""}`, { token });
}

export function createCommonTask(token: string, body: unknown) {
  return apiRequest<CommonTaskEntry>("/api/site-operations/common-tasks", { method: "POST", token, body });
}

export function getCommonTask(token: string, entryId: string) {
  return apiRequest<CommonTaskEntry>(`/api/site-operations/common-tasks/${entryId}`, { token });
}

export function updateCommonTask(token: string, entryId: string, body: unknown) {
  return apiRequest<CommonTaskEntry>(`/api/site-operations/common-tasks/${entryId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function cloneCommonTask(token: string, entryId: string) {
  return apiRequest<CommonTaskEntry>(`/api/site-operations/common-tasks/${entryId}/clone`, {
    method: "POST",
    token
  });
}

export function issueWorkerMobileEntry(token: string, workerId: string) {
  return apiRequest<WorkerMobileSessionIssueResponse>(`/api/workers/${workerId}/mobile-entry`, {
    method: "POST",
    token
  });
}

export function sendWorkerMobileEntry(token: string, workerId: string) {
  return apiRequest<MessageLog>(`/api/workers/${workerId}/mobile-entry/send`, {
    method: "POST",
    token
  });
}

export function getHazardReports(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<HazardReport[]>(`/api/hazard-reports${query ? `?${query}` : ""}`, { token });
}

export function getStatisticsSummary(token: string) {
  return apiRequest<StatisticsSummary>("/api/statistics/summary", { token });
}

export function getStatisticsSummaryFiltered(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<StatisticsSummary>(`/api/statistics/summary${query ? `?${query}` : ""}`, { token });
}

export function getStatisticsGrade(token: string) {
  return apiRequest<StatisticsGradeResponse>("/api/statistics/grade", { token });
}

export function getStatisticsGradeFiltered(token: string, search: URLSearchParams) {
  const query = search.toString();
  return apiRequest<StatisticsGradeResponse>(`/api/statistics/grade${query ? `?${query}` : ""}`, { token });
}

export function getMessages(token: string, search?: URLSearchParams) {
  const query = search?.toString();
  return apiRequest<MessageLog[]>(`/api/messages${query ? `?${query}` : ""}`, { token });
}

export function sendMessages(token: string, body: { worker_ids: string[]; message_type: string; body?: string }) {
  return apiRequest<MessageLog[]>("/api/messages/send", { method: "POST", token, body });
}

export function getChecklistTemplates(token: string) {
  return apiRequest<ChecklistTemplateRecord[]>("/api/checklists/templates", { token });
}

export function getChecklistTemplate(token: string, templateId: string) {
  return apiRequest<ChecklistTemplateRecord>(`/api/checklists/templates/${templateId}`, { token });
}

export function createChecklistTemplate(
  token: string,
  body: { site_id: string; title: string; category: string; checklist_items: string[] }
) {
  return apiRequest<ChecklistTemplateRecord>("/api/checklists/templates", { method: "POST", token, body });
}

export function updateChecklistTemplate(
  token: string,
  templateId: string,
  body: { title?: string; category?: string; checklist_items?: string[]; note?: string }
) {
  return apiRequest<ChecklistTemplateRecord>(`/api/checklists/templates/${templateId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function getChecklistExecutions(token: string, siteId?: string) {
  return apiRequest<ChecklistExecutionRecord[]>(
    `/api/checklists/executions${siteId ? `?site_id=${siteId}` : ""}`,
    { token }
  );
}

export function getChecklistExecution(token: string, executionId: string) {
  return apiRequest<ChecklistExecutionRecord>(`/api/checklists/executions/${executionId}`, { token });
}

export function createChecklistExecution(
  token: string,
  body: {
    site_id: string;
    template_id: string;
    title: string;
    work_date: string;
    inspector_name: string;
    items: Array<{ label: string; status: "ok" | "n/a" | "issue"; note?: string; action_note?: string; photo_urls: string[] }>;
    summary?: string;
  }
) {
  return apiRequest<ChecklistExecutionRecord>("/api/checklists/executions", { method: "POST", token, body });
}

export function updateChecklistExecution(
  token: string,
  executionId: string,
  body: {
    title?: string;
    work_date?: string;
    inspector_name?: string;
    items?: Array<{ label: string; status: "ok" | "n/a" | "issue"; note?: string; action_note?: string; photo_urls: string[] }>;
    summary?: string;
  }
) {
  return apiRequest<ChecklistExecutionRecord>(`/api/checklists/executions/${executionId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function getSafetyBudget(token: string, siteId?: string) {
  return apiRequest<SafetyBudgetItem[]>(`/api/safety-budget${siteId ? `?site_id=${siteId}` : ""}`, { token });
}

export function getSafetyBudgetSummary(token: string, siteId?: string) {
  return apiRequest<SafetyBudgetSummary>(`/api/safety-budget/summary${siteId ? `?site_id=${siteId}` : ""}`, { token });
}

export function createSafetyBudget(
  token: string,
  body: { site_id: string; month: string; category: string; status?: string; budget_amount: number; spent_amount: number; note?: string }
) {
  return apiRequest<SafetyBudgetItem>("/api/safety-budget", { method: "POST", token, body });
}

export function updateSafetyBudget(
  token: string,
  budgetId: string,
  body: { month?: string; category?: string; status?: string; budget_amount?: number; spent_amount?: number; note?: string }
) {
  return apiRequest<SafetyBudgetItem>(`/api/safety-budget/${budgetId}`, { method: "PATCH", token, body });
}

export function getBaseDocuments(token: string, siteId?: string) {
  return apiRequest<BaseDocumentRecord[]>(
    `/api/admin-docs/base-documents${siteId ? `?site_id=${siteId}` : ""}`,
    { token }
  );
}

export function getBaseDocumentSummary(token: string, siteId?: string) {
  return apiRequest<BaseDocumentSummary>(
    `/api/admin-docs/base-documents/summary${siteId ? `?site_id=${siteId}` : ""}`,
    { token }
  );
}

export function createBaseDocument(
  token: string,
  body: { site_id: string; title: string; status: string; owner_name: string; note?: string }
) {
  return apiRequest<BaseDocumentRecord>("/api/admin-docs/base-documents", { method: "POST", token, body });
}

export function updateBaseDocument(
  token: string,
  documentId: string,
  body: { title?: string; status?: string; owner_name?: string; note?: string }
) {
  return apiRequest<BaseDocumentRecord>(`/api/admin-docs/base-documents/${documentId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function getHazardReport(token: string, reportId: string) {
  return apiRequest<HazardReport>(`/api/hazard-reports/${reportId}`, { token });
}

export function updateHazardReport(
  token: string,
  reportId: string,
  body: { status: "received" | "reviewing" | "resolved"; review_note?: string | null }
) {
  return apiRequest<HazardReport>(`/api/hazard-reports/${reportId}`, {
    method: "PATCH",
    token,
    body
  });
}

export function getMobileWorkerView(token: string) {
  return apiRequest<MobileWorkerView>("/api/mobile/worker-view", { token });
}

export function requestMobileAuth(phone: string) {
  return apiRequest<MobileAuthChallenge>("/api/mobile/auth/request", {
    method: "POST",
    body: { phone }
  });
}

export function verifyMobileAuth(challengeToken: string, verificationCode: string) {
  return apiRequest<MobileAuthVerifyResponse>("/api/mobile/auth/verify", {
    method: "POST",
    body: { challenge_token: challengeToken, verification_code: verificationCode }
  });
}

export function verifyMobileEntry(entryToken: string) {
  return apiRequest<MobileAuthVerifyResponse>("/api/mobile/auth/entry", {
    method: "POST",
    body: { entry_token: entryToken }
  });
}

export function getMobileMe(token: string) {
  return apiRequest<MobileWorkerIdentity>("/api/mobile/me", { token });
}

export function getMobileTodayBrief(token: string) {
  return apiRequest<MobileTodayBrief>("/api/mobile/today-brief", { token });
}

export function getMobileNotices(token: string) {
  return apiRequest<MobileNotice[]>("/api/mobile/notices", { token });
}

export function acknowledgeMobileNotice(token: string, documentId: string) {
  return apiRequest<MobileSignResponse>("/api/mobile/notice-acknowledgements", {
    method: "POST",
    token,
    body: { document_id: documentId }
  });
}

export function mobileCheckIn(token: string) {
  return apiRequest<MobileSignResponse>("/api/mobile/check-in", { method: "POST", token });
}

export function mobileCheckOut(token: string) {
  return apiRequest<AttendanceRecord>("/api/mobile/check-out", { method: "POST", token });
}

export function getMyTodayAttendance(token: string) {
  return apiRequest<AttendanceRecord | null>("/api/attendance/me/today", { token });
}

export function mobileEducationSign(token: string, documentId: string) {
  return apiRequest<MobileSignResponse>("/api/mobile/education-sign", {
    method: "POST",
    token,
    body: { document_id: documentId }
  });
}

export function mobileEducationSignWithSignature(
  token: string,
  body: { document_id: string; signature_name: string; signature_data_url: string; note?: string }
) {
  return apiRequest<MobileSignResponse>("/api/mobile/education-sign", {
    method: "POST",
    token,
    body
  });
}

export function mobileTbmSign(token: string, documentId: string) {
  return apiRequest<MobileSignResponse>("/api/mobile/tbm-sign", {
    method: "POST",
    token,
    body: { document_id: documentId }
  });
}

export function mobileTbmSignWithSignature(
  token: string,
  body: { document_id: string; signature_name: string; signature_data_url: string; note?: string }
) {
  return apiRequest<MobileSignResponse>("/api/mobile/tbm-sign", {
    method: "POST",
    token,
    body
  });
}

export function createMobileHazardReport(
  token: string,
  body: { title: string; description: string; photo_urls: string[] }
) {
  return apiRequest<HazardReport>("/api/mobile/hazard-report", {
    method: "POST",
    token,
    body
  });
}

export function checkOutWorkerAttendance(token: string, workerId: string) {
  return apiRequest<AttendanceRecord>("/api/attendance/check-out", {
    method: "POST",
    token,
    body: { worker_id: workerId }
  });
}
