import type { ReactNode } from "react";

import type { PartnerCompany, SafetyDocument, Site } from "@/lib/types";
import type { CoreDocumentType } from "@/lib/document-meta";

type CoreDocumentFormProps = {
  documentType: CoreDocumentType;
  sites: Site[];
  partners: PartnerCompany[];
  initialDocument?: SafetyDocument | null;
  readOnly?: boolean;
};

function getValue(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (Array.isArray(value)) {
    return value.join("\n");
  }
  if (typeof value === "boolean") {
    return value ? "true" : "";
  }
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function Section({
  title,
  description,
  children
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel nested-panel document-section">
      <div className="panel-header">
        <div>
          <h3>{title}</h3>
          {description ? <span>{description}</span> : null}
        </div>
      </div>
      <div className="form-stack">{children}</div>
    </section>
  );
}

export function CoreDocumentForm({
  documentType,
  sites,
  partners,
  initialDocument,
  readOnly = false
}: CoreDocumentFormProps) {
  const payload = initialDocument?.payload ?? {};

  return (
    <div className="page-stack">
      <Section title="기본 정보" description="문서 운영에 필요한 공통 정보를 입력합니다.">
        <div className="form-grid">
          <label className="field field-full">
            <span>문서 제목</span>
            <input name="title" defaultValue={initialDocument?.title ?? ""} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>현장</span>
            <select
              name="site_id"
              defaultValue={initialDocument?.site_id ?? sites[0]?.id ?? ""}
              disabled={readOnly}
              required
            >
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>협력사</span>
            <select
              name="partner_company_id"
              defaultValue={initialDocument?.partner_company_id ?? ""}
              disabled={readOnly}
            >
              <option value="">미선택</option>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>작업일</span>
            <input
              name="work_date"
              type="date"
              defaultValue={initialDocument?.work_date?.slice(0, 10) ?? ""}
              disabled={readOnly}
              required
            />
          </label>
          <label className="field field-full">
            <span>관리 요약</span>
            <textarea name="summary" rows={3} defaultValue={initialDocument?.summary ?? ""} disabled={readOnly} required />
          </label>
        </div>
      </Section>

      {documentType === "tbm" ? (
        <>
          <Section title="작업 개요" description="당일 작업 범위와 투입 계획을 정리합니다.">
            <div className="form-grid">
              <label className="field field-full">
                <span>작업개요</span>
                <textarea
                  name="work_summary"
                  rows={3}
                  defaultValue={getValue(payload as Record<string, unknown>, "work_summary")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>작업구간</span>
                <input
                  name="work_zone"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_zone")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>투입인원</span>
                <input
                  name="workforce_count"
                  type="number"
                  min="1"
                  defaultValue={getValue(payload as Record<string, unknown>, "workforce_count")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="위험요인 및 교육" description="현장 위험요인과 전달해야 할 교육 내용을 기록합니다.">
            <div className="form-grid">
              <label className="field field-full">
                <span>핵심위험</span>
                <textarea
                  name="key_hazards"
                  rows={5}
                  defaultValue={getValue(payload as Record<string, unknown>, "key_hazards")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>교육내용</span>
                <textarea
                  name="education_notes"
                  rows={5}
                  defaultValue={getValue(payload as Record<string, unknown>, "education_notes")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>서명대상</span>
                <textarea
                  name="signature_targets"
                  rows={4}
                  defaultValue={getValue(payload as Record<string, unknown>, "signature_targets")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
        </>
      ) : null}

      {documentType === "safety_education" ? (
        <>
          <Section title="교육 개요" description="교육 종류와 진행 담당 정보를 정리합니다.">
            <div className="form-grid">
              <label className="field">
                <span>교육 구분</span>
                <input
                  name="education_category"
                  defaultValue={getValue(payload as Record<string, unknown>, "education_category")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>강사명</span>
                <input
                  name="instructor_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "instructor_name")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="교육 내용 및 대상" description="교육 내용과 서명 대상 협력사를 입력합니다.">
            <div className="form-grid">
              <label className="field field-full">
                <span>교육 내용</span>
                <textarea
                  name="education_content"
                  rows={6}
                  defaultValue={getValue(payload as Record<string, unknown>, "education_content")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>대상 협력사</span>
                <textarea
                  name="target_companies"
                  rows={4}
                  defaultValue={getValue(payload as Record<string, unknown>, "target_companies")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
        </>
      ) : null}

      {documentType === "hazard_notice" ? (
        <>
          <Section title="위험 공지 내용" description="위험구역과 주요 위험요인을 구체적으로 안내합니다.">
            <div className="form-grid">
              <label className="field">
                <span>작업구역</span>
                <input
                  name="work_zone"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_zone")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>위험요인</span>
                <textarea
                  name="hazard_factors"
                  rows={5}
                  defaultValue={getValue(payload as Record<string, unknown>, "hazard_factors")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>조치사항</span>
                <textarea
                  name="action_items"
                  rows={5}
                  defaultValue={getValue(payload as Record<string, unknown>, "action_items")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="전달 대상" description="공지 확인이 필요한 협력사 또는 작업 대상을 입력합니다.">
            <label className="field field-full">
              <span>전달대상</span>
              <textarea
                name="target_companies"
                rows={4}
                defaultValue={getValue(payload as Record<string, unknown>, "target_companies")}
                disabled={readOnly}
                required
              />
            </label>
          </Section>
        </>
      ) : null}

      {documentType === "work_instruction" ? (
        <>
          <Section title="지시 개요" description="공정과 담당자를 기준으로 작업 지시 범위를 명확히 합니다.">
            <div className="form-grid">
              <label className="field">
                <span>대상 공정</span>
                <input
                  name="process_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "process_name")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>협력사명</span>
                <input
                  name="partner_company_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "partner_company_name")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>담당자</span>
                <input
                  name="supervisor_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "supervisor_name")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>전달일</span>
                <input
                  name="delivery_date"
                  defaultValue={getValue(payload as Record<string, unknown>, "delivery_date")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="작업 지시 내용" description="현장에서 따라야 할 작업 지시 사항을 입력합니다.">
            <div className="form-grid">
              <label className="field field-full">
                <span>지시 내용</span>
                <textarea
                  name="instruction_details"
                  rows={6}
                  defaultValue={getValue(payload as Record<string, unknown>, "instruction_details")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>확인 대상</span>
                <textarea
                  name="acknowledgement_targets"
                  rows={4}
                  defaultValue={getValue(payload as Record<string, unknown>, "acknowledgement_targets")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
        </>
      ) : null}

      {documentType === "risk_assessment" ? (
        <>
          <Section title="평가 기본 정보" description="공종과 세부작업 기준으로 위험성평가 대상을 정리합니다.">
            <div className="form-grid">
              <label className="field">
                <span>공종</span>
                <input
                  name="trade"
                  defaultValue={getValue(payload as Record<string, unknown>, "trade")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>세부작업</span>
                <input
                  name="work_type"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_type")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>작업위치</span>
                <input
                  name="work_area"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_area")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>평가기간</span>
                <input
                  name="assessment_period"
                  defaultValue={getValue(payload as Record<string, unknown>, "assessment_period")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="위험요인 및 감소대책" description="위험요인과 감소대책을 항목 단위로 정리합니다.">
            <div className="form-grid">
              <label className="field field-full">
                <span>위험요인 목록</span>
                <textarea
                  name="risk_items"
                  rows={6}
                  defaultValue={getValue(payload as Record<string, unknown>, "risk_items")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field field-full">
                <span>감소대책</span>
                <textarea
                  name="mitigation_measures"
                  rows={6}
                  defaultValue={getValue(payload as Record<string, unknown>, "mitigation_measures")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
        </>
      ) : null}

      {documentType === "work_permit" ? (
        <>
          <Section title="허가 기본 정보" description="위험작업 허가 범위와 승인 조건을 입력합니다.">
            <div className="form-grid">
              <label className="field">
                <span>작업명</span>
                <input
                  name="work_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_name")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>작업구역</span>
                <input
                  name="work_zone"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_zone")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field">
                <span>작업시간</span>
                <input
                  name="work_time"
                  defaultValue={getValue(payload as Record<string, unknown>, "work_time")}
                  disabled={readOnly}
                  required
                />
              </label>
              <label className="field checkbox-field">
                <span>위험작업 여부</span>
                <input
                  name="high_risk_work"
                  type="checkbox"
                  defaultChecked={Boolean((payload as Record<string, unknown>).high_risk_work)}
                  disabled={readOnly}
                />
              </label>
              <label className="field">
                <span>승인자</span>
                <input
                  name="approver_name"
                  defaultValue={getValue(payload as Record<string, unknown>, "approver_name")}
                  disabled={readOnly}
                  required
                />
              </label>
            </div>
          </Section>
          <Section title="통제조치" description="작업 허가를 위한 통제조치와 현장 조건을 기록합니다.">
            <label className="field field-full">
              <span>통제조치</span>
              <textarea
                name="control_measures"
                rows={6}
                defaultValue={getValue(payload as Record<string, unknown>, "control_measures")}
                disabled={readOnly}
                required
              />
            </label>
          </Section>
        </>
      ) : null}
    </div>
  );
}
