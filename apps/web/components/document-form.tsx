import type { PartnerCompany, SafetyDocument, Site } from "@/lib/types";

type DocumentFormProps = {
  documentType:
    | "tbm"
    | "risk_assessment"
    | "work_permit"
    | "hazard_notice"
    | "inspection_log"
    | "safety_education"
    | "safety_work_log"
    | "safety_inspection_log"
    | "patrol_inspection_log"
    | "work_plan"
    | "work_instruction"
    | "checklist";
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

export function DocumentForm({
  documentType,
  sites,
  partners,
  initialDocument,
  readOnly = false
}: DocumentFormProps) {
  const payload = initialDocument?.payload ?? {};

  return (
    <>
      <div className="form-grid">
        <label className="field">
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
      </div>

      <label className="field">
        <span>문서 요약</span>
        <textarea
          name="summary"
          rows={3}
          defaultValue={initialDocument?.summary ?? ""}
          disabled={readOnly}
          required
        />
      </label>

      {documentType === "tbm" ? (
        <div className="form-grid">
          <label className="field">
            <span>작업개요</span>
            <input
              name="work_summary"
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
          <label className="field field-full">
            <span>핵심위험</span>
            <textarea
              name="key_hazards"
              rows={4}
              defaultValue={getValue(payload as Record<string, unknown>, "key_hazards")}
              disabled={readOnly}
              required
            />
          </label>
          <label className="field field-full">
            <span>교육내용</span>
            <textarea
              name="education_notes"
              rows={4}
              defaultValue={getValue(payload as Record<string, unknown>, "education_notes")}
              disabled={readOnly}
              required
            />
          </label>
          <label className="field field-full">
            <span>서명대상</span>
            <textarea
              name="signature_targets"
              rows={3}
              defaultValue={getValue(payload as Record<string, unknown>, "signature_targets")}
              disabled={readOnly}
              required
            />
          </label>
        </div>
      ) : null}

      {documentType === "risk_assessment" ? (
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
          <label className="field field-full">
            <span>위험요인 목록</span>
            <textarea
              name="risk_items"
              rows={5}
              defaultValue={getValue(payload as Record<string, unknown>, "risk_items")}
              disabled={readOnly}
              required
            />
          </label>
          <label className="field field-full">
            <span>감소대책</span>
            <textarea
              name="mitigation_measures"
              rows={5}
              defaultValue={getValue(payload as Record<string, unknown>, "mitigation_measures")}
              disabled={readOnly}
              required
            />
          </label>
        </div>
      ) : null}

      {documentType === "work_permit" ? (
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
          <label className="field field-full">
            <span>통제조치</span>
            <textarea
              name="control_measures"
              rows={5}
              defaultValue={getValue(payload as Record<string, unknown>, "control_measures")}
              disabled={readOnly}
              required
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
      ) : null}

      {documentType === "hazard_notice" ? (
        <div className="form-grid">
          <label className="field">
            <span>작업구역</span>
            <input name="work_zone" defaultValue={getValue(payload as Record<string, unknown>, "work_zone")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>위험요인</span>
            <textarea name="hazard_factors" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "hazard_factors")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>조치사항</span>
            <textarea name="action_items" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "action_items")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>대상 협력사</span>
            <textarea name="target_companies" rows={3} defaultValue={getValue(payload as Record<string, unknown>, "target_companies")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}

      {documentType === "safety_education" ? (
        <div className="form-grid">
          <label className="field">
            <span>교육 구분</span>
            <input name="education_category" defaultValue={getValue(payload as Record<string, unknown>, "education_category") || getValue(payload as Record<string, unknown>, "education_title")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>강사명</span>
            <input name="instructor_name" defaultValue={getValue(payload as Record<string, unknown>, "instructor_name")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>교육 내용</span>
            <textarea name="education_content" rows={5} defaultValue={getValue(payload as Record<string, unknown>, "education_content") || getValue(payload as Record<string, unknown>, "education_notes")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>대상 협력사</span>
            <textarea name="target_companies" rows={3} defaultValue={getValue(payload as Record<string, unknown>, "target_companies")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}

      {documentType === "safety_work_log" ? (
        <div className="form-grid">
          <label className="field field-full">
            <span>주요 업무</span>
            <textarea name="main_tasks" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "main_tasks")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>이슈 사항</span>
            <textarea name="issue_notes" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "issue_notes")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>조치 내용</span>
            <textarea name="action_notes" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "action_notes")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>인계 사항</span>
            <textarea name="handover_notes" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "handover_notes")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}

      {documentType === "safety_inspection_log" ? (
        <div className="form-grid">
          <label className="field">
            <span>점검 구역</span>
            <input name="inspection_zone" defaultValue={getValue(payload as Record<string, unknown>, "inspection_zone")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>점검 항목</span>
            <textarea name="checklist_items" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "checklist_items")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>지적 사항</span>
            <textarea name="issues_found" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "issues_found")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>조치 내용</span>
            <textarea name="action_taken" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "action_taken")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>사진 URL</span>
            <textarea name="photo_urls" rows={3} defaultValue={getValue(payload as Record<string, unknown>, "photo_urls")} disabled={readOnly} />
          </label>
        </div>
      ) : null}

      {documentType === "patrol_inspection_log" ? (
        <div className="form-grid">
          <label className="field">
            <span>순회 구역</span>
            <input name="patrol_zone" defaultValue={getValue(payload as Record<string, unknown>, "patrol_zone")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>지적 사항</span>
            <textarea name="findings" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "findings")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>개선 조치</span>
            <textarea name="improvement_actions" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "improvement_actions")} disabled={readOnly} required />
          </label>
          <label className="field checkbox-field">
            <span>후속 조치 필요</span>
            <input name="follow_up_required" type="checkbox" defaultChecked={Boolean((payload as Record<string, unknown>).follow_up_required)} disabled={readOnly} />
          </label>
        </div>
      ) : null}

      {documentType === "work_plan" ? (
        <div className="form-grid">
          <label className="field">
            <span>작업명</span>
            <input name="work_name" defaultValue={getValue(payload as Record<string, unknown>, "work_name")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>공종</span>
            <input name="trade" defaultValue={getValue(payload as Record<string, unknown>, "trade")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>작업기간</span>
            <input name="work_period" defaultValue={getValue(payload as Record<string, unknown>, "work_period")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>투입인원</span>
            <input name="workforce_count" type="number" min="1" defaultValue={getValue(payload as Record<string, unknown>, "workforce_count")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>장비</span>
            <textarea name="equipment" rows={3} defaultValue={getValue(payload as Record<string, unknown>, "equipment")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>위험요소</span>
            <textarea name="hazards" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "hazards")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>안전대책</span>
            <textarea name="safety_measures" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "safety_measures")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}

      {documentType === "work_instruction" ? (
        <div className="form-grid">
          <label className="field">
            <span>대상 공정</span>
            <input name="process_name" defaultValue={getValue(payload as Record<string, unknown>, "process_name")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>협력사명</span>
            <input name="partner_company_name" defaultValue={getValue(payload as Record<string, unknown>, "partner_company_name")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>담당자</span>
            <input name="supervisor_name" defaultValue={getValue(payload as Record<string, unknown>, "supervisor_name")} disabled={readOnly} required />
          </label>
          <label className="field">
            <span>전달일</span>
            <input name="delivery_date" defaultValue={getValue(payload as Record<string, unknown>, "delivery_date")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>작업 지시 내용</span>
            <textarea name="instruction_details" rows={5} defaultValue={getValue(payload as Record<string, unknown>, "instruction_details")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>확인 대상</span>
            <textarea name="acknowledgement_targets" rows={3} defaultValue={getValue(payload as Record<string, unknown>, "acknowledgement_targets")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}

      {documentType === "checklist" ? (
        <div className="form-grid">
          <label className="field">
            <span>체크리스트명</span>
            <input name="template_name" defaultValue={getValue(payload as Record<string, unknown>, "template_name")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>점검 항목</span>
            <textarea name="checklist_items" rows={5} defaultValue={getValue(payload as Record<string, unknown>, "checklist_items")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>점검 결과</span>
            <textarea name="inspection_result" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "inspection_result")} disabled={readOnly} required />
          </label>
          <label className="field field-full">
            <span>조치 메모</span>
            <textarea name="action_notes" rows={4} defaultValue={getValue(payload as Record<string, unknown>, "action_notes")} disabled={readOnly} required />
          </label>
        </div>
      ) : null}
    </>
  );
}
