import type { DocumentType } from "@/lib/types";

export type BoardDocumentType =
  | "tbm"
  | "safety_education"
  | "hazard_notice"
  | "work_instruction"
  | "risk_assessment"
  | "work_permit"
  | "safety_work_log"
  | "safety_inspection_log"
  | "patrol_inspection_log"
  | "work_plan";

export type BoardConfig = {
  type: BoardDocumentType;
  href: string;
  title: string;
  description: string;
  createHref: string;
  createLabel: string;
  filterMode: "delivery" | "approval" | "record";
};

export const boardConfigs: Record<BoardDocumentType, BoardConfig> = {
  tbm: {
    type: "tbm",
    href: "/safety/tbm",
    title: "TBM 게시판",
    description: "작업일 기준 TBM 문서를 조회하고 서명 완료율과 미서명 현황을 관리합니다.",
    createHref: "/safety/new/tbm",
    createLabel: "TBM 작성",
    filterMode: "delivery"
  },
  safety_education: {
    type: "safety_education",
    href: "/safety/educations",
    title: "안전교육 게시판",
    description: "교육 구분과 교육일, 대상자 완료율을 기준으로 교육 문서를 관리합니다.",
    createHref: "/safety/new/safety_education",
    createLabel: "안전교육 작성",
    filterMode: "delivery"
  },
  hazard_notice: {
    type: "hazard_notice",
    href: "/safety/notices",
    title: "유해·위험 공지 게시판",
    description: "작업구역별 공지 문서를 모아 보고 확인율과 미확인자 중심으로 운영합니다.",
    createHref: "/safety/new/hazard_notice",
    createLabel: "유해·위험 공지 작성",
    filterMode: "delivery"
  },
  work_instruction: {
    type: "work_instruction",
    href: "/safety/work-instructions",
    title: "작업지시서 게시판",
    description: "공정과 협력사, 담당자, 확인율을 기준으로 작업지시서를 관리합니다.",
    createHref: "/safety/new/work_instruction",
    createLabel: "작업지시서 작성",
    filterMode: "delivery"
  },
  risk_assessment: {
    type: "risk_assessment",
    href: "/safety/risk-assessments",
    title: "위험성평가 게시판",
    description: "공종, 세부작업, 기간과 상태를 기준으로 위험성평가 문서를 관리합니다.",
    createHref: "/safety/new/risk_assessment",
    createLabel: "위험성평가 작성",
    filterMode: "approval"
  },
  work_permit: {
    type: "work_permit",
    href: "/safety/work-permits",
    title: "작업허가서 게시판",
    description: "작업명, 구역, 시간과 승인상태를 기준으로 작업허가서를 관리합니다.",
    createHref: "/safety/new/work_permit",
    createLabel: "작업허가서 작성",
    filterMode: "approval"
  },
  safety_work_log: {
    type: "safety_work_log",
    href: "/safety/work-logs",
    title: "안전 업무일지 게시판",
    description: "당일 주요 업무, 조치 내용, 인계 사항을 기준으로 안전 업무일지를 관리합니다.",
    createHref: "/safety/new/safety_work_log",
    createLabel: "안전 업무일지 작성",
    filterMode: "record"
  },
  safety_inspection_log: {
    type: "safety_inspection_log",
    href: "/safety/inspection-logs",
    title: "안전 점검일지 게시판",
    description: "점검 구역과 지적 사항, 조치 여부를 기준으로 안전 점검일지를 관리합니다.",
    createHref: "/safety/new/safety_inspection_log",
    createLabel: "안전 점검일지 작성",
    filterMode: "record"
  },
  patrol_inspection_log: {
    type: "patrol_inspection_log",
    href: "/safety/patrol-logs",
    title: "순회 점검일지 게시판",
    description: "순회 구역과 개선 조치 현황을 기준으로 순회 점검일지를 관리합니다.",
    createHref: "/safety/new/patrol_inspection_log",
    createLabel: "순회 점검일지 작성",
    filterMode: "record"
  },
  work_plan: {
    type: "work_plan",
    href: "/safety/work-plans",
    title: "작업계획서 게시판",
    description: "공종, 작업기간, 협력사와 상태를 기준으로 작업계획서를 관리합니다.",
    createHref: "/safety/new/work_plan",
    createLabel: "작업계획서 작성",
    filterMode: "approval"
  }
};

export const boardOrder: BoardDocumentType[] = [
  "tbm",
  "safety_education",
  "hazard_notice",
  "safety_work_log",
  "safety_inspection_log",
  "patrol_inspection_log",
  "work_instruction",
  "risk_assessment",
  "work_permit",
  "work_plan"
];

export function isBoardDocumentType(value: string): value is BoardDocumentType {
  return value in boardConfigs;
}

export function boardHrefForType(type: DocumentType) {
  return isBoardDocumentType(type) ? boardConfigs[type].href : "/safety";
}
