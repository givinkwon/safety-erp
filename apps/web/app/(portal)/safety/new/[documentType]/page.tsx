import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { CoreDocumentEditor } from "@/components/core-document-editor";
import { DocumentForm } from "@/components/document-form";
import {
  createChecklistExecution,
  createChecklistTemplate,
  createHazardNoticeDocument,
  createPatrolInspectionLogDocument,
  createRiskAssessmentDocument,
  createSafetyEducationDocument,
  createSafetyInspectionLogDocument,
  createSafetyWorkLogDocument,
  createTbmDocument,
  createWorkInstructionDocument,
  createWorkPlanDocument,
  createWorkPermitDocument,
  getChecklistExecutions,
  getChecklistTemplates,
  getPartners,
  getSafetyDocument,
  getSafetyDocuments,
  getSites,
  submitDocument
} from "@/lib/api";
import { coreDocumentDescriptions, documentTypeLabels, isCoreDocumentType } from "@/lib/document-meta";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import type { DocumentType } from "@/lib/types";

function splitLines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export default async function NewDocumentPage({
  params,
  searchParams
}: {
  params: Promise<{ documentType: DocumentType }>;
  searchParams?: Promise<{ source_document_id?: string }>;
}) {
  const { documentType } = await params;
  const search = await searchParams;
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
  const sites = await getSites(token);
  const siteId = sites[0]?.id ?? "";
  const partners = siteId ? await getPartners(token, siteId) : [];
  const checklistTemplates = documentType === "checklist" ? await getChecklistTemplates(token) : [];
  const checklistExecutions = documentType === "checklist" ? await getChecklistExecutions(token, siteId) : [];
  const supportsRecentCopy = !isCoreDocumentType(documentType) && documentType !== "checklist";
  const recentByType = !supportsRecentCopy
    ? []
    : await getSafetyDocuments(
        token,
        new URLSearchParams(
          documentType && siteId
            ? {
                type: documentType,
                site_id: siteId,
              }
            : undefined
        )
      );
  let initialDocument = null;
  if (supportsRecentCopy && search?.source_document_id) {
    const recentMatch = recentByType.find((item) => item.id === search.source_document_id) ?? null;
    if (recentMatch) {
      initialDocument = recentMatch;
    } else {
      try {
        const sourceDocument = await getSafetyDocument(token, search.source_document_id);
        if (sourceDocument.document_type === documentType) {
          initialDocument = sourceDocument;
        }
      } catch {
        initialDocument = null;
      }
    }
  }

  if (documentType === "checklist") {
    const defaultTemplate = checklistTemplates[0];

    async function handleCreateTemplate(formData: FormData) {
      "use server";
      const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
      await createChecklistTemplate(token, {
        site_id: String(formData.get("site_id") ?? ""),
        title: String(formData.get("title") ?? ""),
        category: String(formData.get("category") ?? ""),
        checklist_items: splitLines(formData.get("checklist_items"))
      });
      redirect("/safety/new/checklist");
    }

    async function handleCreateExecution(formData: FormData) {
      "use server";
      const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
      const templateId = String(formData.get("template_id") ?? "");
      const template = checklistTemplates.find((item) => item.id === templateId);
      const items = (template?.checklist_items ?? []).map((label, index) => ({
        label,
        status: String(formData.get(`status_${index}`) ?? "ok") as "ok" | "n/a" | "issue",
        note: String(formData.get(`note_${index}`) ?? ""),
        action_note: String(formData.get(`action_note_${index}`) ?? ""),
        photo_urls: splitLines(formData.get(`photo_urls_${index}`))
      }));

      await createChecklistExecution(token, {
        site_id: String(formData.get("site_id") ?? ""),
        template_id: templateId,
        title: String(formData.get("execution_title") ?? ""),
        work_date: String(formData.get("work_date") ?? ""),
        inspector_name: String(formData.get("inspector_name") ?? ""),
        summary: String(formData.get("summary") ?? ""),
        items
      });
      redirect("/safety/new/checklist");
    }

    return (
      <div className="page-stack">
        <section className="page-header-card">
          <div>
            <p className="eyebrow">체크리스트</p>
            <h2>체크리스트 운영</h2>
            <p className="muted">체크리스트는 템플릿과 실행 기록 중심으로 관리합니다.</p>
          </div>
        </section>

        <section className="panel-grid">
          <section className="panel">
            <div className="panel-header">
              <h3>템플릿 등록</h3>
              <span>{checklistTemplates.length}개 템플릿</span>
            </div>
            <form action={handleCreateTemplate} className="form-stack">
              <input type="hidden" name="site_id" value={siteId} />
              <div className="form-grid">
                <label className="field">
                  <span>템플릿명</span>
                  <input name="title" placeholder="현장관리자 셀프 체크" required />
                </label>
                <label className="field">
                  <span>분류</span>
                  <input name="category" placeholder="일반" required />
                </label>
                <label className="field field-full">
                  <span>체크 항목</span>
                  <textarea name="checklist_items" rows={8} placeholder={"통로 확보\n보호구 착용\n위험구역 통제"} required />
                </label>
              </div>
              <div className="row-actions">
                <button className="secondary-button" type="submit">
                  템플릿 저장
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h3>실행 기록 작성</h3>
              <span>선택 템플릿 기준</span>
            </div>
            <form action={handleCreateExecution} className="form-stack">
              <input type="hidden" name="site_id" value={siteId} />
              <div className="form-grid">
                <label className="field">
                  <span>템플릿</span>
                  <select name="template_id" defaultValue={defaultTemplate?.id ?? ""} required>
                    {checklistTemplates.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>기록명</span>
                  <input name="execution_title" defaultValue={defaultTemplate ? `${defaultTemplate.title} 실행` : ""} required />
                </label>
                <label className="field">
                  <span>점검일</span>
                  <input name="work_date" type="date" required />
                </label>
                <label className="field">
                  <span>점검자</span>
                  <input name="inspector_name" placeholder="이윤범" required />
                </label>
                <label className="field field-full">
                  <span>요약</span>
                  <textarea name="summary" rows={3} />
                </label>
              </div>
              {defaultTemplate ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>항목</th>
                        <th>상태</th>
                        <th>실행 메모</th>
                        <th>조치 메모</th>
                        <th>사진 URL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {defaultTemplate.checklist_items.map((item, index) => (
                        <tr key={`${item}-${index}`}>
                          <td>{item}</td>
                          <td>
                            <select name={`status_${index}`} defaultValue="ok">
                              <option value="ok">ok</option>
                              <option value="n/a">n/a</option>
                              <option value="issue">지적</option>
                            </select>
                          </td>
                          <td>
                            <input name={`note_${index}`} />
                          </td>
                          <td>
                            <input name={`action_note_${index}`} />
                          </td>
                          <td>
                            <textarea name={`photo_urls_${index}`} rows={2} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="muted">먼저 템플릿을 하나 등록해 주세요.</p>
              )}
              <div className="row-actions">
                <button className="primary-button" type="submit" disabled={!defaultTemplate}>
                  실행 기록 저장
                </button>
              </div>
            </form>
          </section>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>템플릿 및 최근 실행 기록</h3>
          </div>
          <div className="panel-grid">
            <div className="panel nested-panel">
              <div className="list-stack">
                {checklistTemplates.map((item) => (
                  <div key={item.id} className="task-row">
                    <div>
                      <strong>
                        <Link href={`/safety/checklists/templates/${item.id}`}>{item.title}</Link>
                      </strong>
                      <p>{item.category}</p>
                    </div>
                    <div className="badge badge-neutral">{item.checklist_items.length}항목</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel nested-panel">
              <div className="list-stack">
                {checklistExecutions.map((item) => (
                  <div key={item.id} className="task-row">
                    <div>
                      <strong>
                        <Link href={`/safety/checklists/executions/${item.id}`}>{item.title}</Link>
                      </strong>
                      <p>{item.template_title} / {item.work_date} / {item.inspector_name}</p>
                      <p>{item.summary ?? "-"}</p>
                    </div>
                    <div className="badge badge-neutral">{item.items.filter((entry) => entry.status === "issue").length}건 지적</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Link href="/safety" className="nav-link">
            안전문서 관리로 돌아가기
          </Link>
        </section>
      </div>
    );
  }

  async function handleCreateDocument(formData: FormData) {
    "use server";

    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? "";
    const title = String(formData.get("title") ?? "");
    const site_id = String(formData.get("site_id") ?? "");
    const partner_company_id = String(formData.get("partner_company_id") ?? "") || null;
    const work_date = String(formData.get("work_date") ?? "");
    const summary = String(formData.get("summary") ?? "");

    let createdDocumentId: string | null = null;

    if (documentType === "tbm") {
      const created = await createTbmDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          work_summary: String(formData.get("work_summary") ?? ""),
          work_zone: String(formData.get("work_zone") ?? ""),
          workforce_count: Number(formData.get("workforce_count") ?? 1),
          key_hazards: splitLines(formData.get("key_hazards")),
          education_notes: String(formData.get("education_notes") ?? ""),
          signature_targets: splitLines(formData.get("signature_targets"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "risk_assessment") {
      const created = await createRiskAssessmentDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          trade: String(formData.get("trade") ?? ""),
          work_type: String(formData.get("work_type") ?? ""),
          work_area: String(formData.get("work_area") ?? ""),
          assessment_period: String(formData.get("assessment_period") ?? ""),
          risk_items: splitLines(formData.get("risk_items")),
          mitigation_measures: splitLines(formData.get("mitigation_measures"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "work_permit") {
      const created = await createWorkPermitDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          work_name: String(formData.get("work_name") ?? ""),
          work_zone: String(formData.get("work_zone") ?? ""),
          work_time: String(formData.get("work_time") ?? ""),
          high_risk_work: formData.get("high_risk_work") === "on",
          control_measures: splitLines(formData.get("control_measures")),
          approver_name: String(formData.get("approver_name") ?? "")
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "hazard_notice") {
      const created = await createHazardNoticeDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          work_zone: String(formData.get("work_zone") ?? ""),
          hazard_factors: splitLines(formData.get("hazard_factors")),
          action_items: splitLines(formData.get("action_items")),
          target_companies: splitLines(formData.get("target_companies"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "safety_education") {
      const created = await createSafetyEducationDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          education_category: String(formData.get("education_category") ?? ""),
          education_content: String(formData.get("education_content") ?? ""),
          instructor_name: String(formData.get("instructor_name") ?? ""),
          target_companies: splitLines(formData.get("target_companies"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "safety_work_log") {
      const created = await createSafetyWorkLogDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          main_tasks: String(formData.get("main_tasks") ?? ""),
          issue_notes: String(formData.get("issue_notes") ?? ""),
          action_notes: String(formData.get("action_notes") ?? ""),
          handover_notes: String(formData.get("handover_notes") ?? "")
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "safety_inspection_log") {
      const created = await createSafetyInspectionLogDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          inspection_zone: String(formData.get("inspection_zone") ?? ""),
          checklist_items: splitLines(formData.get("checklist_items")),
          issues_found: splitLines(formData.get("issues_found")),
          action_taken: String(formData.get("action_taken") ?? ""),
          photo_urls: splitLines(formData.get("photo_urls"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "patrol_inspection_log") {
      const created = await createPatrolInspectionLogDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          patrol_zone: String(formData.get("patrol_zone") ?? ""),
          findings: splitLines(formData.get("findings")),
          improvement_actions: splitLines(formData.get("improvement_actions")),
          follow_up_required: formData.get("follow_up_required") === "on"
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "work_plan") {
      const created = await createWorkPlanDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          work_name: String(formData.get("work_name") ?? ""),
          trade: String(formData.get("trade") ?? ""),
          work_period: String(formData.get("work_period") ?? ""),
          workforce_count: Number(formData.get("workforce_count") ?? 1),
          equipment: splitLines(formData.get("equipment")),
          hazards: splitLines(formData.get("hazards")),
          safety_measures: splitLines(formData.get("safety_measures"))
        }
      });
      createdDocumentId = created.id;
    }

    if (documentType === "work_instruction") {
      const created = await createWorkInstructionDocument(token, {
        title,
        site_id,
        partner_company_id,
        work_date,
        summary,
        payload: {
          instruction_details: String(formData.get("instruction_details") ?? ""),
          process_name: String(formData.get("process_name") ?? ""),
          partner_company_name: String(formData.get("partner_company_name") ?? ""),
          supervisor_name: String(formData.get("supervisor_name") ?? ""),
          delivery_date: String(formData.get("delivery_date") ?? ""),
          acknowledgement_targets: splitLines(formData.get("acknowledgement_targets"))
        }
      });
      createdDocumentId = created.id;
    }

    if (formData.get("intent") === "submit" && createdDocumentId) {
      await submitDocument(token, createdDocumentId);
    }

    redirect("/safety");
  }

  return (
    <div className="page-stack">
      <section className="page-header-card">
        <div>
          <p className="eyebrow">신규 문서</p>
          <h2>{documentTypeLabels[documentType]} 작성</h2>
          <p className="muted">
            {isCoreDocumentType(documentType)
              ? coreDocumentDescriptions[documentType]
              : "현장 운영 문서를 등록하고 이후 상세 화면에서 상태와 이력을 관리합니다."}
          </p>
        </div>
      </section>

      {isCoreDocumentType(documentType) ? (
        <CoreDocumentEditor
          documentType={documentType}
          sites={sites}
          partners={partners}
          initialDocument={null}
          sourceDocumentId={search?.source_document_id ?? null}
          aiEnabled={Boolean(process.env.GEMINI_API_KEY)}
          submitAction={handleCreateDocument}
          mode="create"
        />
      ) : supportsRecentCopy ? (
        <section className="panel-grid">
          <form action={handleCreateDocument} className="panel form-stack">
            <DocumentForm documentType={documentType} sites={sites} partners={partners} initialDocument={initialDocument} />
            <div className="row-actions">
              <button type="submit" className="primary-button">
                문서 저장
              </button>
            </div>
          </form>

          <aside className="panel nested-panel detail-panel">
            <div className="panel-header">
              <div>
                <h3>최근 문서 불러오기</h3>
                <span>이전 문서를 선택해 새 문서의 기본값으로 사용할 수 있습니다.</span>
              </div>
              {search?.source_document_id ? (
                <Link href={`/safety/new/${documentType}`} className="secondary-button">
                  빈 양식으로 시작
                </Link>
              ) : null}
            </div>
            {search?.source_document_id && initialDocument ? (
              <div className="metric-card">
                <span>현재 복사 기준</span>
                <strong>{initialDocument.title}</strong>
                <p className="muted">{initialDocument.work_date}</p>
              </div>
            ) : null}
            <div className="list-stack">
              {recentByType.slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  href={`/safety/new/${documentType}?source_document_id=${item.id}`}
                  className="task-row"
                >
                  <div>
                    <strong>{item.title}</strong>
                    <p>
                      {item.work_date} / {item.partner_company ?? "협력사 미지정"}
                    </p>
                  </div>
                  <div className="badge badge-neutral">{item.status}</div>
                </Link>
              ))}
              {recentByType.length === 0 ? (
                <div className="empty-state">
                  <strong>불러올 이전 문서가 없습니다.</strong>
                  <p className="muted">기능이 비어 있는 것이 아니라 아직 같은 유형의 문서가 등록되지 않았습니다.</p>
                </div>
              ) : null}
            </div>
          </aside>
        </section>
      ) : (
        <form action={handleCreateDocument} className="panel form-stack">
          <DocumentForm documentType={documentType} sites={sites} partners={partners} initialDocument={initialDocument} />
          <div className="row-actions">
            <button type="submit" className="primary-button">
              문서 저장
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
