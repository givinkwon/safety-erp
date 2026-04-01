import type { DocumentHistoryItem, PartnerCompany, SafetyDocument } from "@/lib/types";
import type { CoreDocumentType } from "@/lib/document-meta";

export type CoreFieldType = "text" | "textarea" | "number" | "date" | "checkbox" | "select";

export type CoreFieldConfig = {
  name: string;
  label: string;
  type: CoreFieldType;
  required?: boolean;
  rows?: number;
  min?: number;
  placeholder?: string;
  options?: Array<{ label: string; value: string }>;
};

export type CoreSectionConfig = {
  id: string;
  title: string;
  description: string;
  fieldNames: string[];
};

export type CoreDocumentConfig = {
  sections: CoreSectionConfig[];
  fields: Record<string, CoreFieldConfig>;
};

export type CoreDocumentFormState = Record<string, string | boolean>;

const sharedFields: Record<string, CoreFieldConfig> = {
  title: { name: "title", label: "문서 제목", type: "text", required: true },
  site_id: { name: "site_id", label: "현장", type: "select", required: true },
  partner_company_id: { name: "partner_company_id", label: "협력사", type: "select" },
  work_date: { name: "work_date", label: "작업일", type: "date", required: true },
  summary: { name: "summary", label: "관리 요약", type: "textarea", rows: 3, required: true },
};

export const coreDocumentConfigs: Record<CoreDocumentType, CoreDocumentConfig> = {
  tbm: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "작업 개요", title: "작업 개요", description: "당일 작업 범위와 투입 계획을 정리합니다.", fieldNames: ["work_summary", "work_zone", "workforce_count"] },
      { id: "위험요인 및 교육", title: "위험요인 및 교육", description: "현장 위험요인과 전달해야 할 교육 내용을 기록합니다.", fieldNames: ["key_hazards", "education_notes", "signature_targets"] },
    ],
    fields: {
      ...sharedFields,
      work_summary: { name: "work_summary", label: "작업개요", type: "textarea", rows: 3, required: true },
      work_zone: { name: "work_zone", label: "작업구간", type: "text", required: true },
      workforce_count: { name: "workforce_count", label: "투입인원", type: "number", min: 1, required: true },
      key_hazards: { name: "key_hazards", label: "핵심위험", type: "textarea", rows: 5, required: true },
      education_notes: { name: "education_notes", label: "교육내용", type: "textarea", rows: 5, required: true },
      signature_targets: { name: "signature_targets", label: "서명대상", type: "textarea", rows: 4, required: true },
    },
  },
  safety_education: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "교육 개요", title: "교육 개요", description: "교육 종류와 진행 담당 정보를 정리합니다.", fieldNames: ["education_category", "instructor_name"] },
      { id: "교육 내용 및 대상", title: "교육 내용 및 대상", description: "교육 내용과 서명 대상 협력사를 입력합니다.", fieldNames: ["education_content", "target_companies"] },
    ],
    fields: {
      ...sharedFields,
      education_category: { name: "education_category", label: "교육 구분", type: "text", required: true },
      instructor_name: { name: "instructor_name", label: "강사명", type: "text", required: true },
      education_content: { name: "education_content", label: "교육 내용", type: "textarea", rows: 6, required: true },
      target_companies: { name: "target_companies", label: "대상 협력사", type: "textarea", rows: 4, required: true },
    },
  },
  hazard_notice: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "위험 공지 내용", title: "위험 공지 내용", description: "위험구역과 주요 위험요인을 구체적으로 안내합니다.", fieldNames: ["work_zone", "hazard_factors", "action_items"] },
      { id: "전달 대상", title: "전달 대상", description: "공지 확인이 필요한 협력사 또는 작업 대상을 입력합니다.", fieldNames: ["target_companies"] },
    ],
    fields: {
      ...sharedFields,
      work_zone: { name: "work_zone", label: "작업구역", type: "text", required: true },
      hazard_factors: { name: "hazard_factors", label: "위험요인", type: "textarea", rows: 5, required: true },
      action_items: { name: "action_items", label: "조치사항", type: "textarea", rows: 5, required: true },
      target_companies: { name: "target_companies", label: "전달대상", type: "textarea", rows: 4, required: true },
    },
  },
  work_instruction: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "작업 지시 개요", title: "작업 지시 개요", description: "대상 공정과 담당 정보를 정리합니다.", fieldNames: ["process_name", "partner_company_name", "supervisor_name", "delivery_date"] },
      { id: "지시 내용 및 확인 대상", title: "지시 내용 및 확인 대상", description: "전달할 지시와 확인 대상을 입력합니다.", fieldNames: ["instruction_details", "acknowledgement_targets"] },
    ],
    fields: {
      ...sharedFields,
      process_name: { name: "process_name", label: "대상 공정", type: "text", required: true },
      partner_company_name: { name: "partner_company_name", label: "협력사명", type: "text", required: true },
      supervisor_name: { name: "supervisor_name", label: "담당자", type: "text", required: true },
      delivery_date: { name: "delivery_date", label: "전달일", type: "date", required: true },
      instruction_details: { name: "instruction_details", label: "지시 내용", type: "textarea", rows: 6, required: true },
      acknowledgement_targets: { name: "acknowledgement_targets", label: "확인 대상", type: "textarea", rows: 4, required: true },
    },
  },
  risk_assessment: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "평가 대상", title: "평가 대상", description: "공종과 세부작업, 평가 기간을 입력합니다.", fieldNames: ["trade", "work_type", "work_area", "assessment_period"] },
      { id: "위험성평가 항목", title: "위험성평가 항목", description: "위험요인과 감소대책을 정리합니다.", fieldNames: ["risk_items", "mitigation_measures"] },
    ],
    fields: {
      ...sharedFields,
      trade: { name: "trade", label: "공종", type: "text", required: true },
      work_type: { name: "work_type", label: "세부작업", type: "text", required: true },
      work_area: { name: "work_area", label: "작업위치", type: "text", required: true },
      assessment_period: { name: "assessment_period", label: "평가기간", type: "text", required: true },
      risk_items: { name: "risk_items", label: "위험요인", type: "textarea", rows: 5, required: true },
      mitigation_measures: { name: "mitigation_measures", label: "감소대책", type: "textarea", rows: 5, required: true },
    },
  },
  work_permit: {
    sections: [
      { id: "기본 정보", title: "기본 정보", description: "문서 운영에 필요한 공통 정보를 입력합니다.", fieldNames: ["title", "site_id", "partner_company_id", "work_date", "summary"] },
      { id: "허가 대상 작업", title: "허가 대상 작업", description: "작업명, 구역, 시간과 위험작업 여부를 입력합니다.", fieldNames: ["work_name", "work_zone", "work_time", "high_risk_work"] },
      { id: "통제 조치 및 승인", title: "통제 조치 및 승인", description: "통제 조치와 승인자를 정리합니다.", fieldNames: ["control_measures", "approver_name"] },
    ],
    fields: {
      ...sharedFields,
      work_name: { name: "work_name", label: "작업명", type: "text", required: true },
      work_zone: { name: "work_zone", label: "작업구역", type: "text", required: true },
      work_time: { name: "work_time", label: "작업시간", type: "text", required: true },
      high_risk_work: { name: "high_risk_work", label: "위험작업 여부", type: "checkbox" },
      control_measures: { name: "control_measures", label: "통제조치", type: "textarea", rows: 5, required: true },
      approver_name: { name: "approver_name", label: "승인자", type: "text", required: true },
    },
  },
};

function formatFieldValue(value: unknown): string | boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join("\n");
  }
  if (typeof value === "number") {
    return String(value);
  }
  return typeof value === "string" ? value : "";
}

export function createEmptyCoreDocumentState(documentType: CoreDocumentType, defaultSiteId: string) {
  const config = coreDocumentConfigs[documentType];
  const state: CoreDocumentFormState = {};

  Object.values(config.fields).forEach((field) => {
    if (field.type === "checkbox") {
      state[field.name] = false;
      return;
    }
    if (field.name === "site_id") {
      state[field.name] = defaultSiteId;
      return;
    }
    state[field.name] = "";
  });

  return state;
}

export function documentToCoreFormState(
  documentType: CoreDocumentType,
  initialDocument: SafetyDocument | null | undefined,
  defaultSiteId: string
) {
  const state = createEmptyCoreDocumentState(documentType, defaultSiteId);
  if (!initialDocument) {
    return state;
  }

  state.title = initialDocument.title;
  state.site_id = initialDocument.site_id;
  state.partner_company_id = initialDocument.partner_company_id ?? "";
  state.work_date = initialDocument.work_date.slice(0, 10);
  state.summary = initialDocument.summary;

  Object.entries(initialDocument.payload).forEach(([key, value]) => {
    if (!(key in state)) {
      return;
    }
    state[key] = formatFieldValue(value);
  });

  return state;
}

export function historyItemToCoreFormState(
  documentType: CoreDocumentType,
  item: DocumentHistoryItem,
  currentState: CoreDocumentFormState
) {
  const nextState: CoreDocumentFormState = {
    ...currentState,
    title: item.title,
    summary: item.summary,
    partner_company_id: item.partner_company_id ?? "",
  };
  Object.entries(item.payload).forEach(([key, value]) => {
    if (!(key in nextState)) {
      return;
    }
    nextState[key] = formatFieldValue(value);
  });
  return nextState;
}

export function applySectionValues(
  currentState: CoreDocumentFormState,
  values: Record<string, unknown>,
) {
  const nextState = { ...currentState };
  Object.entries(values).forEach(([key, value]) => {
    if (!(key in nextState)) {
      return;
    }
    nextState[key] = formatFieldValue(value);
  });
  return nextState;
}

export function buildPartnerOptions(partners: PartnerCompany[]) {
  return [{ label: "미선택", value: "" }, ...partners.map((partner) => ({ label: partner.name, value: partner.id }))];
}

