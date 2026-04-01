import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CoreDocumentEditor } from "@/components/core-document-editor";
import { CoreDocumentForm } from "@/components/core-document-form";
import { DocumentForm } from "@/components/document-form";
import { QrCodeImage } from "@/components/qr-code-image";
import {
  getDocumentDeliverySummary,
  getDocumentAcknowledgements,
  getDocumentSignatures,
  getPartners,
  getSafetyDocument,
  getSites,
  issueDocumentSignatureSessions,
  sendDocumentSignatureRequests,
  sendSingleDocumentSignatureRequest,
  submitDocument,
  updateSafetyDocument
} from "@/lib/api";
import {
  coreDocumentDescriptions,
  documentStatusLabels,
  documentTypeLabels,
  isCoreDocumentType,
  supportsDocumentPdf
} from "@/lib/document-meta";
import { SESSION_COOKIE_NAME } from "@/lib/session";

const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_BASE_URL ?? "http://localhost:3000";

function splitLines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export default async function DocumentDetailPage({
  params
}: {
  params: Promise<{ documentId: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const { documentId } = await params;
  const document = await getSafetyDocument(token, documentId);
  const sites = await getSites(token);
  const partners = await getPartners(token, document.site_id);
  const signatures =
    document.document_type === "tbm" || document.document_type === "safety_education"
      ? await getDocumentSignatures(token, documentId)
      : [];
  const acknowledgements =
    document.document_type === "hazard_notice" || document.document_type === "work_instruction"
      ? await getDocumentAcknowledgements(token, documentId)
      : [];
  const deliverySummary =
    document.document_type === "tbm" ||
    document.document_type === "safety_education" ||
    document.document_type === "hazard_notice" ||
    document.document_type === "work_instruction"
      ? await getDocumentDeliverySummary(token, documentId)
      : null;
  const readOnly = document.status === "submitted" || document.status === "approved";

  async function handleSave(formData: FormData) {
    "use server";

    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    const payload: Record<string, unknown> = {};

    if (document.document_type === "tbm") {
      payload.work_summary = String(formData.get("work_summary") ?? "");
      payload.work_zone = String(formData.get("work_zone") ?? "");
      payload.workforce_count = Number(formData.get("workforce_count") ?? 1);
      payload.key_hazards = splitLines(formData.get("key_hazards"));
      payload.education_notes = String(formData.get("education_notes") ?? "");
      payload.signature_targets = splitLines(formData.get("signature_targets"));
    }

    if (document.document_type === "risk_assessment") {
      payload.trade = String(formData.get("trade") ?? "");
      payload.work_type = String(formData.get("work_type") ?? "");
      payload.work_area = String(formData.get("work_area") ?? "");
      payload.assessment_period = String(formData.get("assessment_period") ?? "");
      payload.risk_items = splitLines(formData.get("risk_items"));
      payload.mitigation_measures = splitLines(formData.get("mitigation_measures"));
    }

    if (document.document_type === "work_permit") {
      payload.work_name = String(formData.get("work_name") ?? "");
      payload.work_zone = String(formData.get("work_zone") ?? "");
      payload.work_time = String(formData.get("work_time") ?? "");
      payload.high_risk_work = formData.get("high_risk_work") === "on";
      payload.control_measures = splitLines(formData.get("control_measures"));
      payload.approver_name = String(formData.get("approver_name") ?? "");
    }

    if (document.document_type === "hazard_notice") {
      payload.work_zone = String(formData.get("work_zone") ?? "");
      payload.hazard_factors = splitLines(formData.get("hazard_factors"));
      payload.action_items = splitLines(formData.get("action_items"));
      payload.target_companies = splitLines(formData.get("target_companies"));
    }

    if (document.document_type === "safety_education") {
      payload.education_category = String(formData.get("education_category") ?? "");
      payload.education_content = String(formData.get("education_content") ?? "");
      payload.instructor_name = String(formData.get("instructor_name") ?? "");
      payload.target_companies = splitLines(formData.get("target_companies"));
    }

    if (document.document_type === "safety_work_log") {
      payload.main_tasks = String(formData.get("main_tasks") ?? "");
      payload.issue_notes = String(formData.get("issue_notes") ?? "");
      payload.action_notes = String(formData.get("action_notes") ?? "");
      payload.handover_notes = String(formData.get("handover_notes") ?? "");
    }

    if (document.document_type === "safety_inspection_log") {
      payload.inspection_zone = String(formData.get("inspection_zone") ?? "");
      payload.checklist_items = splitLines(formData.get("checklist_items"));
      payload.issues_found = splitLines(formData.get("issues_found"));
      payload.action_taken = String(formData.get("action_taken") ?? "");
      payload.photo_urls = splitLines(formData.get("photo_urls"));
    }

    if (document.document_type === "patrol_inspection_log") {
      payload.patrol_zone = String(formData.get("patrol_zone") ?? "");
      payload.findings = splitLines(formData.get("findings"));
      payload.improvement_actions = splitLines(formData.get("improvement_actions"));
      payload.follow_up_required = formData.get("follow_up_required") === "on";
    }

    if (document.document_type === "work_plan") {
      payload.work_name = String(formData.get("work_name") ?? "");
      payload.trade = String(formData.get("trade") ?? "");
      payload.work_period = String(formData.get("work_period") ?? "");
      payload.workforce_count = Number(formData.get("workforce_count") ?? 1);
      payload.equipment = splitLines(formData.get("equipment"));
      payload.hazards = splitLines(formData.get("hazards"));
      payload.safety_measures = splitLines(formData.get("safety_measures"));
    }

    if (document.document_type === "work_instruction") {
      payload.instruction_details = String(formData.get("instruction_details") ?? "");
      payload.process_name = String(formData.get("process_name") ?? "");
      payload.partner_company_name = String(formData.get("partner_company_name") ?? "");
      payload.supervisor_name = String(formData.get("supervisor_name") ?? "");
      payload.delivery_date = String(formData.get("delivery_date") ?? "");
      payload.acknowledgement_targets = splitLines(formData.get("acknowledgement_targets"));
    }

    if (document.document_type === "checklist") {
      payload.template_name = String(formData.get("template_name") ?? "");
      payload.checklist_items = splitLines(formData.get("checklist_items"));
      payload.inspection_result = String(formData.get("inspection_result") ?? "");
      payload.action_notes = String(formData.get("action_notes") ?? "");
    }

    await updateSafetyDocument(token, document.id, {
      title: String(formData.get("title") ?? ""),
      partner_company_id: String(formData.get("partner_company_id") ?? "") || null,
      work_date: String(formData.get("work_date") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      payload
    });

    if (formData.get("intent") === "submit") {
      await submitDocument(token, document.id);
    }

    redirect(`/safety/${document.id}`);
  }

  async function handleIssueSessions() {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await issueDocumentSignatureSessions(token, documentId);
    redirect(`/safety/${documentId}`);
  }

  async function handleSendAll() {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await sendDocumentSignatureRequests(token, documentId);
    redirect(`/safety/${documentId}`);
  }

  async function handleSendSingle(formData: FormData) {
    "use server";
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    await sendSingleDocumentSignatureRequest(token, documentId, String(formData.get("worker_id") ?? ""));
    redirect(`/safety/${documentId}`);
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">문서 상세</p>
          <h2>{document.title}</h2>
          <p className="muted">
            {documentTypeLabels[document.document_type]} / {documentStatusLabels[document.status]} / 작성자 {document.author_name}
          </p>
          {isCoreDocumentType(document.document_type) ? <p className="muted">{coreDocumentDescriptions[document.document_type]}</p> : null}
        </div>
        {supportsDocumentPdf(document.document_type) || document.document_type !== "checklist" ? (
          <div className="row-actions">
            {document.document_type !== "checklist" ? (
              <Link href={`/safety/new/${document.document_type}?source_document_id=${document.id}`} className="secondary-button">
                이 문서 기준 새로 작성
              </Link>
            ) : null}
            {supportsDocumentPdf(document.document_type) ? (
              <Link href={`/safety/${document.id}/pdf`} className="secondary-button">
                PDF 저장
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      {deliverySummary ? (
        <section className="metrics-grid compact">
          <article className="metric-card">
            <span>대상자</span>
            <strong>{deliverySummary.eligible_count}명</strong>
          </article>
          <article className="metric-card">
            <span>완료</span>
            <strong>{deliverySummary.completed_count}명</strong>
          </article>
          <article className="metric-card">
            <span>미완료</span>
            <strong>{deliverySummary.pending_count}명</strong>
          </article>
          <article className="metric-card">
            <span>완료율</span>
            <strong>{deliverySummary.completion_rate}%</strong>
          </article>
        </section>
      ) : null}

      {!readOnly && isCoreDocumentType(document.document_type) ? (
        <CoreDocumentEditor
          documentType={document.document_type}
          sites={sites}
          partners={partners}
          initialDocument={document}
          aiEnabled={Boolean(process.env.GEMINI_API_KEY)}
          submitAction={handleSave}
          mode="edit"
        />
      ) : (
        <form action={handleSave} className="panel form-stack">
          {isCoreDocumentType(document.document_type) ? (
            <CoreDocumentForm
              documentType={document.document_type}
              sites={sites}
              partners={partners}
              initialDocument={document}
              readOnly={readOnly}
            />
          ) : (
            <DocumentForm
              documentType={document.document_type}
              sites={sites}
              partners={partners}
              initialDocument={document}
              readOnly={readOnly}
            />
          )}
          <div className="row-actions">
            {!readOnly ? (
              <>
                <button type="submit" name="intent" value="save" className="secondary-button">
                  임시저장
                </button>
                <button type="submit" name="intent" value="submit" className="primary-button">
                  제출
                </button>
                {supportsDocumentPdf(document.document_type) ? (
                  <Link href={`/safety/${document.id}/pdf`} className="secondary-button">
                    PDF 저장
                  </Link>
                ) : null}
              </>
            ) : (
              <p className="muted">제출 또는 승인된 문서는 결재 화면과 배포 현황에서 관리합니다.</p>
            )}
          </div>
        </form>
      )}

      {signatures.length > 0 ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>서명 현황</h3>
              <span>대상자 서명 이행 상태와 배포 현황</span>
            </div>
            <div className="row-actions">
              <form action={handleIssueSessions}>
                <button type="submit" className="secondary-button">
                  링크 일괄 발급
                </button>
              </form>
              <form action={handleSendAll}>
                <button type="submit" className="primary-button">
                  미서명자 문자 발송
                </button>
              </form>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>근로자</th>
                  <th>상태</th>
                  <th>서명시각</th>
                  <th>서명자명</th>
                  <th>메모</th>
                  <th>서명</th>
                  <th>진입 링크</th>
                  <th>처리</th>
                </tr>
              </thead>
              <tbody>
                {signatures.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.worker_name}</strong>
                      <p>
                        {item.company} / {item.trade}
                      </p>
                    </td>
                    <td>
                      <span className={`badge ${item.status === "signed" ? "badge-approved" : "badge-neutral"}`}>
                        {item.status === "signed" ? "완료" : "미서명"}
                      </span>
                    </td>
                    <td>{item.signed_at ?? "-"}</td>
                    <td>{item.signature_name ?? "-"}</td>
                    <td>{item.note ?? "-"}</td>
                    <td>
                      {item.signature_url ? (
                        <Link href={item.signature_url} target="_blank" className="secondary-button">
                          서명 보기
                        </Link>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>
                      {item.active_entry_url ? (
                        <div className="action-stack">
                          <Link href={item.active_entry_url} className="nav-link">
                            링크 열기
                          </Link>
                          <QrCodeImage value={`${APP_BASE_URL}${item.active_entry_url}`} />
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>
                      {item.status === "pending" ? (
                        <form action={handleSendSingle}>
                          <input type="hidden" name="worker_id" value={item.worker_id} />
                          <button type="submit" className="primary-button">
                            문자 재전송
                          </button>
                        </form>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {acknowledgements.length > 0 ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>{document.document_type === "work_instruction" ? "작업지시 확인 현황" : "공지 확인 현황"}</h3>
              <span>{document.document_type === "work_instruction" ? "작업지시 전달 및 확인 상태" : "유해·위험 공지 전달 및 확인 상태"}</span>
            </div>
            <div className="row-actions">
              <form action={handleIssueSessions}>
                <button type="submit" className="secondary-button">
                  링크 일괄 발급
                </button>
              </form>
              <form action={handleSendAll}>
                <button type="submit" className="primary-button">
                  미확인자 문자 발송
                </button>
              </form>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>근로자</th>
                  <th>상태</th>
                  <th>확인시각</th>
                  <th>진입 링크</th>
                  <th>처리</th>
                </tr>
              </thead>
              <tbody>
                {acknowledgements.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.worker_name}</strong>
                      <p>
                        {item.company} / {item.trade}
                      </p>
                    </td>
                    <td>
                      <span className={`badge ${item.status === "acknowledged" ? "badge-approved" : "badge-neutral"}`}>
                        {item.status === "acknowledged" ? "확인 완료" : "미확인"}
                      </span>
                    </td>
                    <td>{item.acknowledged_at ?? "-"}</td>
                    <td>
                      {item.active_entry_url ? (
                        <div className="action-stack">
                          <Link href={item.active_entry_url} className="nav-link">
                            링크 열기
                          </Link>
                          <QrCodeImage value={`${APP_BASE_URL}${item.active_entry_url}`} />
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>
                      {item.status === "pending" ? (
                        <form action={handleSendSingle}>
                          <input type="hidden" name="worker_id" value={item.worker_id} />
                          <button type="submit" className="primary-button">
                            문자 재전송
                          </button>
                        </form>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
