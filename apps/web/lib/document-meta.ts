import type { DocumentStatus, DocumentType } from "@/lib/types";

export const documentTypeLabels: Record<DocumentType, string> = {
  tbm: "TBM",
  risk_assessment: "위험성평가",
  work_permit: "작업허가서",
  work_plan: "작업계획서",
  inspection_log: "점검일지",
  hazard_notice: "유해·위험 공지",
  safety_education: "안전교육",
  safety_work_log: "안전 업무일지",
  safety_inspection_log: "안전 점검일지",
  patrol_inspection_log: "순회 점검일지",
  work_instruction: "작업지시서",
  checklist: "체크리스트"
};

export const documentStatusLabels: Record<DocumentStatus, string> = {
  draft: "작성중",
  submitted: "제출됨",
  approved: "승인",
  rejected: "반려"
};

export const coreDocumentTypes = [
  "tbm",
  "safety_education",
  "hazard_notice",
  "work_instruction",
  "risk_assessment",
  "work_permit"
] as const;

export const pdfDocumentTypes = [
  ...coreDocumentTypes,
  "work_plan",
  "safety_work_log",
  "safety_inspection_log",
  "patrol_inspection_log"
] as const;

export type CoreDocumentType = (typeof coreDocumentTypes)[number];
export type PdfDocumentType = (typeof pdfDocumentTypes)[number];

export function isCoreDocumentType(documentType: DocumentType): documentType is CoreDocumentType {
  return coreDocumentTypes.includes(documentType as CoreDocumentType);
}

export function supportsDocumentPdf(documentType: DocumentType) {
  return pdfDocumentTypes.includes(documentType as PdfDocumentType);
}

export const coreDocumentDescriptions: Record<CoreDocumentType, string> = {
  tbm: "당일 작업 위험요인과 교육 내용을 현장 단위로 정리하고 서명까지 관리합니다.",
  safety_education: "교육 구분, 교육 내용, 대상 협력사와 서명 현황을 함께 관리합니다.",
  hazard_notice: "위험구역과 조치사항을 공지하고 대상자 확인 상태를 추적합니다.",
  work_instruction: "공정별 작업 지시 사항을 전달하고 확인 대상자 이행 여부를 관리합니다.",
  risk_assessment: "공종과 세부작업별 위험요인, 감소대책을 문서화합니다.",
  work_permit: "위험작업 허가 조건과 통제조치를 승인 흐름에 맞춰 기록합니다."
};
